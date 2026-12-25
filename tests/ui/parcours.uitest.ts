// Parcours complets dans un vrai navigateur. Lancer avec « bun run test:ui » (Chrome requis).
import { afterAll, afterEach, beforeAll, beforeEach, expect, setDefaultTimeout, test } from 'bun:test'
import { type App, openApp } from './navigateur'

setDefaultTimeout(60000)

let app: App
beforeAll(async () => {
  app = await openApp()
})
afterAll(() => app?.close())
beforeEach(() => app.reset())
afterEach(() => expect(app.errors).toEqual([]))

const openBook = async (title: string) => {
  await app.go('/catalogue')
  await app.fill('input[type=search]', title)
  // La grille se met à jour juste après la saisie : cliquer avant viserait un livre qui se déplace.
  await app.until(
    'document.querySelectorAll(".book-grid li").length === 1',
    `La recherche ne donne pas un seul livre : ${title}`,
  )
  await app.click(title)
  await app.until('document.querySelector("dialog[open]")', 'La fiche du livre ne s’ouvre pas')
}
const dialogClosed = () => app.until('!document.querySelector("dialog[open]")', 'La fenêtre reste ouverte')

test('un mauvais mot de passe est refusé, le bon ouvre la session', async () => {
  await app.signIn('camille', 'mauvais')
  await app.see('Identifiant ou mot de passe incorrect.')
  await app.signIn('camille')
  await app.see('Bonjour Camille')
  await app.view.reload()
  await app.see('Bonjour Camille')
})

test('la page de connexion n’affiche aucun mot de passe', async () => {
  await app.see('Se connecter')
  expect(await app.view.evaluate('/(admin|josiane|nathalie|camille|lucas)123/.test(document.body.textContent)')).toBe(
    false,
  )
})

test('un visiteur s’inscrit et arrive sur son accueil', async () => {
  await app.click('Créer un compte')
  await app.see('Confirmer le mot de passe')
  await app.fill('[name=firstName]', 'Inès')
  await app.fill('[name=lastName]', 'Morel')
  await app.fill('[name=email]', 'ines@example.org')
  await app.fill('[name=username]', 'ines')
  await app.fill('[name=password]', 'lecture123')
  await app.fill('[name=confirmation]', 'lecture123')
  await app.click('Créer mon compte')
  await app.see('Bonjour Inès')
  await app.see('Aucun emprunt en cours.')
})

test('un adhérent réserve un livre disponible, l’équipe le lui remet', async () => {
  await app.signIn('camille')
  await app.see('Bonjour Camille')
  await openBook('Candide')
  expect(await app.view.evaluate('document.querySelector("dialog").innerText')).not.toContain('Emprunter')
  await app.click('Réserver')
  await app.see('Mis de côté pour vous')
  await app.view.press('Escape')
  await dialogClosed()
  await app.signOut()

  await app.signIn('josiane')
  await app.see('Réservations à remettre (1)')
  await app.click('Remettre Candide')
  await app.see('Prêt enregistré : Candide.')
  await app.signOut()

  await app.signIn('camille')
  await app.see('Bonjour Camille')
  await app.see('Candide')
})

test('un adhérent prolonge son prêt une fois, pas celui en retard', async () => {
  await app.signIn('camille')
  await app.see('Bonjour Camille')
  expect(await app.text()).not.toContain('prolongé')
  expect(await app.view.evaluate('document.querySelectorAll("[aria-label^=Prolonger]").length')).toBe(1)
  await app.click('Prolonger 1984')
  await app.see('Prêt prolongé de 14 jours : 1984.')
  await app.see(', prolongé')
  await app.until('!document.querySelector("[aria-label^=Prolonger]")', 'Prolonger est encore proposé')
})

test('une bibliothécaire inscrit un adhérent sans e-mail, qui peut se connecter', async () => {
  await app.signIn('josiane')
  await app.click('Inscrire un adhérent')
  await app.fill('dialog [name=firstName]', 'Zoé')
  await app.fill('dialog [name=lastName]', 'Le Goff')
  await app.click('Inscrire')
  await app.see('Indiquez un e-mail ou un téléphone.')
  await app.fill('dialog [name=phone]', '06 00 00 00 00')
  await app.click('Inscrire')
  await app.see('Compte créé : Zoé Le Goff')
  const [username, password] = await app.view.evaluate<string[]>(
    '[...document.querySelectorAll("dialog .secret")].map((node) => node.textContent)',
  )
  expect(username).toBe('zoe.legoff')
  await app.click('J’ai noté ces informations')
  await dialogClosed()
  await app.signOut()
  await app.signIn(username, password)
  await app.see('Bonjour Zoé')
})

test('Échap demande confirmation avant de perdre une saisie', async () => {
  await app.signIn('josiane')
  await app.see('Bonjour Josiane')
  await app.go('/catalogue')
  // Rien de saisi : la fenêtre se ferme directement.
  await app.click('Ajouter un livre')
  await app.until('document.querySelector("dialog[open]")', 'Fenêtre absente')
  await app.view.press('Escape')
  await dialogClosed()

  await app.click('Ajouter un livre')
  await app.fill('dialog [name=title]', 'Mon livre')
  // Plusieurs Échap de suite : Chrome fermerait la fenêtre d'office sans le traitement du clavier.
  for (let count = 0; count < 5; count++) await app.view.press('Escape')
  await app.see('Votre saisie sera perdue.')
  await app.click('Continuer la saisie')
  await app.until('!document.querySelector(".discard")', 'La question reste affichée')
  expect(await app.view.evaluate('document.querySelector("dialog[open] [name=title]").value')).toBe('Mon livre')
  expect(await app.view.evaluate('document.activeElement.name')).toBe('title')
  await app.click('Fermer')
  await app.click('Fermer sans enregistrer')
  await dialogClosed()
})

test('des données illisibles sont signalées, un administrateur peut supprimer la copie', async () => {
  await app.view.evaluate('localStorage.setItem("tilleuls-data-v2", "{abîmé")')
  await app.view.reload()
  await app.see('Les données enregistrées étaient illisibles.')
  await app.see('Prévenez un administrateur.')
  await app.signIn('admin')
  await app.see('Bonjour Claire')
  await app.see('Télécharger l’ancien contenu')
  await app.view.evaluate('void (window.confirm = () => true)')
  await app.click('Le supprimer')
  await app.until('!document.querySelector(".damaged")', 'Le message reste affiché')
  expect(await app.view.evaluate('localStorage.getItem("tilleuls-data-v2-illisible")')).toBe(null)
})

test('une réservation passe de la demande à la remise du livre', async () => {
  // Le Petit Prince : exemplaire unique, en retard chez Camille, attendu par Lucas.
  await app.signIn('josiane')
  await app.see('Livres en retard (1)')
  await app.click('Enregistrer le retour de Le Petit Prince')
  await app.see('Réservations à remettre (1)')
  await app.signOut()

  await app.signIn('lucas')
  await app.see('À retirer à l’accueil')
  await app.signOut()

  // Le livre mis de côté n'est pas empruntable par quelqu'un d'autre : Camille peut seulement le réserver.
  await app.signIn('camille')
  await openBook('Le Petit Prince')
  await app.click('Réserver')
  await app.see('Vous avez réservé ce livre.')
  await app.view.press('Escape')
  await dialogClosed()
  await app.signOut()

  await app.signIn('josiane')
  await app.click('Remettre Le Petit Prince')
  await app.see('Prêt enregistré : Le Petit Prince.')
  await app.see('Rien à traiter')
})

test('un bibliothécaire prête un livre à un adhérent', async () => {
  await app.signIn('nathalie')
  await openBook('Candide')
  // La liste native s'ouvre hors de la page : on choisit l'option par script.
  await app.view.evaluate(`(() => {
    const select = document.querySelector('dialog select')
    select.value = [...select.options].find((option) => option.text.endsWith('Camille')).value
    select.dispatchEvent(new Event('change', { bubbles: true }))
  })()`)
  await app.click('Prêter')
  await app.see('Prêt enregistré pour Camille')
})

test('ajouter un livre : un clic à côté ou sur la barre de défilement garde la saisie', async () => {
  await app.view.resize(1200, 600)
  try {
    await app.signIn('josiane')
    await app.see('Bonjour Josiane')
    await app.go('/catalogue')
    await app.click('Ajouter un livre')
    await app.fill('dialog [name=title]', 'Mon livre')
    const box = await app.view.evaluate<{ right: number; middle: number; bar: number }>(`(() => {
      const dialog = document.querySelector('dialog')
      const { right, top, height } = dialog.getBoundingClientRect()
      return { right, middle: top + height / 2, bar: dialog.offsetWidth - dialog.clientWidth }
    })()`)
    expect(box.bar).toBeGreaterThan(2)
    for (const x of [box.right - 6, box.right + 40]) {
      await app.view.click(x, box.middle)
      await Bun.sleep(200)
      expect(await app.view.evaluate('document.querySelector("dialog[open] [name=title]")?.value')).toBe('Mon livre')
    }
  } finally {
    await app.view.resize(1200, 800)
  }
})

test('fiche d’un livre : un clic à côté la ferme', async () => {
  await app.signIn('camille')
  await app.see('Bonjour Camille')
  await openBook('Candide')
  await app.view.click(5, 400)
  await dialogClosed()
})

test('l’état ouvert ou fermé suit l’heure sans recharger la page', async () => {
  // Horloge pilotée par le test, un mardi, et minuteries d'une minute accélérées.
  await app.view.cdp('Page.enable')
  const { identifier } = (await app.view.cdp('Page.addScriptToEvaluateOnNewDocument', {
    source: `(() => {
      const RealDate = Date
      const realInterval = window.setInterval
      window.testNow = '2026-03-03T17:59:00'
      window.Date = class extends RealDate {
        constructor(...args) { args.length ? super(...args) : super(window.testNow) }
        static now() { return new RealDate(window.testNow).getTime() }
      }
      window.setInterval = (run, delay, ...args) => realInterval(run, delay >= 60000 ? 50 : delay, ...args)
    })()`,
  })) as { identifier: string }
  try {
    await app.reset()
    await app.signIn('josiane')
    await app.see('Ouvert, ferme à 18 h')
    await app.view.evaluate('void (window.testNow = "2026-03-03T18:01:00")')
    await app.until('!document.body.innerText.includes("Ouvert, ferme")', 'Toujours affiché ouvert après 18 h')
    await app.see('Fermé')
  } finally {
    await app.view.cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier })
  }
})

test('un adhérent n’atteint pas les pages de l’équipe, même par leur adresse', async () => {
  await app.signIn('lucas')
  await app.see('Bonjour Lucas')
  for (const page of ['prets', 'statistiques', 'comptes']) {
    await app.go(`/${page}`)
    await app.see('Bonjour Lucas')
    expect(await app.view.evaluate('document.querySelector("h1").textContent')).toBe('Bonjour Lucas')
  }
  expect(await app.view.evaluate('document.querySelector("nav").innerText')).not.toContain('Comptes')
})

test('aucune page ne déborde en largeur sur un téléphone', async () => {
  await app.signIn('admin')
  await app.see('Bonjour')
  await app.view.resize(375, 812)
  try {
    for (const page of ['accueil', 'catalogue', 'prets', 'statistiques', 'comptes', 'aide', 'compte']) {
      await app.go(`/${page}`)
      await app.until(
        page === 'compte'
          ? 'document.title.startsWith("Mon compte")'
          : `document.querySelector('nav [aria-current]')?.hash === '#/${page}'`,
        `Page ${page} non affichée`,
      )
      const { content, screen } = await app.view.evaluate<{ content: number; screen: number }>(
        '({ content: document.documentElement.scrollWidth, screen: document.documentElement.clientWidth })',
      )
      expect({ page, overflow: content - screen }).toEqual({ page, overflow: 0 })
    }
  } finally {
    await app.view.resize(1200, 800)
  }
})
