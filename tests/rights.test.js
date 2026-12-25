// Les boutons masqués ne suffisent pas : chaque règle refuse elle-même une personne sans droit.
import { expect, test } from 'bun:test'
import { createSeed } from '../src/data/seed.js'
import { removeBook, saveBook } from '../src/domain/books.js'
import { borrowBook, cancelReservation, reserveBook, returnLoan } from '../src/domain/circulation.js'
import { changeRole, setPassword, updateProfile } from '../src/domain/users.js'

const day = '2026-03-02'
const seed = createSeed(day)
const bookId = (title) => seed.books.find((book) => book.title === title).id
const { admin, josiane, camille, lucas } = Object.fromEntries(seed.users.map((user) => [user.id, user]))
const book = { title: 'Nouveau', author: 'Autrice', genre: 'Roman', copies: '1' }
const nobody = undefined

// Dans les données de départ, Lucas attend Le Petit Prince et Camille l'a emprunté.
const cases = [
  ['emprunter', borrowBook, { bookId: bookId('Candide'), memberId: 'lucas', day }, [lucas, josiane, admin], [camille, nobody]],
  ['annuler une réservation', cancelReservation, { reservationId: 'reservation-1' }, [lucas, josiane, admin], [camille, nobody]],
  ['enregistrer un retour', returnLoan, { loanId: 'loan-1', day }, [josiane, admin], [camille, lucas, nobody]],
  ['ajouter un livre', saveBook, { values: book }, [josiane, admin], [camille, nobody]],
  ['retirer un livre', removeBook, { id: bookId('Candide') }, [josiane, admin], [camille, nobody]],
  ['modifier un profil', updateProfile, { id: 'lucas', values: lucas }, [lucas], [camille, josiane, admin, nobody]],
  ['changer un mot de passe', setPassword, { id: 'lucas', passwordHash: 'x' }, [lucas, admin], [camille, josiane, nobody]],
  ['changer un rôle', changeRole, { id: 'nathalie', role: 'admin' }, [admin], [camille, josiane, nobody]],
]

for (const [name, rule, params, allowed, refused] of cases) {
  test(`droits : ${name}`, () => {
    for (const actor of allowed) expect(rule(seed, params, actor)).not.toBe(seed)
    for (const actor of refused) expect(() => rule(seed, params, actor)).toThrow('ne permet pas')
  })
}

test('droits : réserver', () => {
  const state = cancelReservation(seed, { reservationId: 'reservation-1' }, lucas)
  const params = { bookId: bookId('Le Petit Prince'), memberId: 'lucas', day }
  for (const actor of [lucas, josiane, admin]) expect(reserveBook(state, params, actor).reservations).toHaveLength(2)
  for (const actor of [camille, nobody]) expect(() => reserveBook(state, params, actor)).toThrow('ne permet pas')
})
