// Ouvre la vraie application (version de production) dans un Chrome sans fenêtre.
// Le navigateur utilise un profil temporaire : les données de votre navigateur ne sont pas touchées.
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { build } from 'vite'

const WAIT = 5000

interface ExceptionThrown {
  exceptionDetails: { text: string; exception?: { description?: string } }
}

export type App = Awaited<ReturnType<typeof openApp>>

export async function openApp() {
  const folder = mkdtempSync(join(tmpdir(), 'tilleuls-'))
  await build({ build: { outDir: folder, emptyOutDir: true }, logLevel: 'error' })
  const server = Bun.serve({
    port: 0,
    hostname: 'localhost',
    async fetch(request) {
      const path = new URL(request.url).pathname
      const file = Bun.file(join(folder, path === '/' ? 'index.html' : path))
      return (await file.exists()) ? new Response(file) : new Response('Introuvable', { status: 404 })
    },
  })

  const errors: string[] = []
  const view = new Bun.WebView({
    width: 1200,
    height: 800,
    // Aucun accès à Internet : les tests ne dépendent pas d'Open Library.
    backend: { type: 'chrome', url: false, argv: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost'] },
  })
  const origin = `http://localhost:${server.port}/`
  await view.navigate(origin)
  await view.cdp('Runtime.enable')
  view.addEventListener('Runtime.exceptionThrown', (event) => {
    const { exceptionDetails } = (event as unknown as { data: ExceptionThrown }).data
    errors.push(exceptionDetails.exception?.description ?? exceptionDetails.text)
  })

  const until = async (expression: string, what: string) => {
    const end = Date.now() + WAIT
    while (Date.now() < end) {
      const value = await view.evaluate(`Boolean(${expression})`)
      if (value) return
      await Bun.sleep(40)
    }
    throw new Error(`${what}\nTexte affiché :\n${(await app.text()).slice(0, 600)}`)
  }

  const app = {
    errors,
    view,
    text: () => view.evaluate<string>('document.body.innerText'),
    until,
    see: (text: string) =>
      until(`document.body.innerText.includes(${JSON.stringify(text)})`, `Texte absent : « ${text} »`),
    // Cherche par nom visible ou accessible, comme un utilisateur, puis clique réellement à cet endroit.
    async click(name: string) {
      await until(
        `(() => {
        document.querySelector('[data-cible]')?.removeAttribute('data-cible')
        const scope = document.querySelector('dialog[open]') ?? document
        const target = [...scope.querySelectorAll('button, a')].find((node) =>
          node.checkVisibility() && (node.getAttribute('aria-label') ?? (node.querySelector('strong') ?? node).textContent).trim() === ${JSON.stringify(name)})
        target?.setAttribute('data-cible', '')
        target?.scrollIntoView({ block: 'center' })
        return Boolean(target)
      })()`,
        `Bouton ou lien absent : « ${name} »`,
      )
      await view.click('[data-cible]', { timeout: WAIT })
    },
    async fill(selector: string, text: string) {
      await view.click(selector, { timeout: WAIT })
      await view.evaluate(`document.querySelector(${JSON.stringify(selector)}).select()`)
      await view.type(text)
    },
    async go(hash: string) {
      await view.evaluate(`void (location.hash = ${JSON.stringify(hash)})`)
    },
    // Repart des données d'origine, sans session.
    async reset() {
      errors.length = 0
      await view.evaluate('(localStorage.clear(), sessionStorage.clear(), history.replaceState(null, "", "/"))')
      await view.navigate(origin)
      await view.reload()
      await app.see('Se connecter')
    },
    async signIn(username: string, password = `${username}123`) {
      await app.fill('[name=username]', username)
      await app.fill('[name=password]', password)
      await app.click('Se connecter')
    },
    async signOut() {
      await view.evaluate('scrollTo(0, 0)')
      await view.click('.account-button', { timeout: WAIT })
      await app.click('Se déconnecter')
      await app.see('Connexion')
    },
    async close() {
      view.close()
      Bun.WebView.closeAll()
      await server.stop(true)
      rmSync(folder, { recursive: true, force: true })
    },
  }
  return app
}
