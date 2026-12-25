// Parcours complets dans un vrai navigateur. Lancer avec « bun run test:ui » (Chrome requis).
import { afterAll, afterEach, beforeAll, beforeEach, expect, setDefaultTimeout, test } from 'bun:test'
import { openApp } from './navigateur.js'

setDefaultTimeout(60000)

let app
beforeAll(async () => { app = await openApp() })
afterAll(() => app?.close())
beforeEach(() => app.reset())
afterEach(() => expect(app.errors).toEqual([]))

const openBook = async (title) => {
  await app.go('/catalogue')
  await app.fill('input[type=search]', title)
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
  expect(await app.view.evaluate('/(admin|josiane|nathalie|camille|lucas)123/.test(document.body.textContent)')).toBe(false)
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

test('un adhérent emprunte un livre et le retrouve à l’accueil', async () => {
  await app.signIn('camille')
  await openBook('Candide')
  await app.click('Emprunter')
  await app.see('Vous avez ce livre.')
  await app.view.press('Escape')
  await dialogClosed()
  await app.go('/accueil')
  await app.see('Bonjour Camille')
  await app.see('Candide')
})

test('une réservation passe de la demande à la remise du livre', async () => {
  // Le Petit Prince : exemplaire unique, en retard chez Camille, attendu par Lucas.
  await app.signIn('josiane')
  await app.see('Livres en retard (1)')
  await app.click('Enregistrer le retour de Le Petit Prince')
  await app.see('Réservations à remettre (1)')
  await app.signOut()

  await app.signIn('lucas')
  await app.see('Mis de côté pour vous')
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
      await app.until(page === 'compte' ? 'document.title.startsWith("Mon compte")' : `document.querySelector('nav [aria-current]')?.hash === '#/${page}'`, `Page ${page} non affichée`)
      const { content, screen } = await app.view.evaluate('({ content: document.documentElement.scrollWidth, screen: document.documentElement.clientWidth })')
      expect({ page, overflow: content - screen }).toEqual({ page, overflow: 0 })
    }
  } finally {
    await app.view.resize(1200, 800)
  }
})
