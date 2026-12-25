// Les boutons masqués ne suffisent pas : chaque règle refuse elle-même une personne sans droit.
import { expect, test } from 'bun:test'
import { createSeed } from '../src/data/seed'
import { removeBook, saveBook } from '../src/domain/books'
import { borrowBook, cancelReservation, extendLoan, reserveBook, returnLoan } from '../src/domain/circulation'
import type { Actor, Rule } from '../src/domain/types'
import { changeRole, setPassword, updateProfile } from '../src/domain/users'
import { must } from './must'

const day = '2026-03-02'
const seed = createSeed(day)
const bookId = (title: string) => must(seed.books.find((book) => book.title === title)).id
const account = (id: string) => must(seed.users.find((user) => user.id === id))
const [admin, josiane, camille, lucas] = [account('admin'), account('josiane'), account('camille'), account('lucas')]
const book = { title: 'Nouveau', author: 'Autrice', genre: 'Roman', copies: '1' }
const nobody = undefined

interface Case<Params> {
  params: Params
  allowed: Actor[]
  refused: Actor[]
}

function checkRights<Params>(name: string, rule: Rule<Params>, { params, allowed, refused }: Case<Params>) {
  test(`droits : ${name}`, () => {
    for (const actor of allowed) expect(rule(seed, params, actor)).not.toBe(seed)
    for (const actor of refused) expect(() => rule(seed, params, actor)).toThrow('ne permet pas')
  })
}

// Dans les données de départ, Lucas attend Le Petit Prince et Camille l'a emprunté.
checkRights('emprunter', borrowBook, {
  params: { bookId: bookId('Candide'), memberId: 'lucas', day },
  allowed: [josiane, admin],
  refused: [lucas, camille, nobody],
})
checkRights('prolonger un prêt', extendLoan, {
  params: { loanId: 'loan-2', day },
  allowed: [lucas, josiane, admin],
  refused: [camille, nobody],
})
checkRights('annuler une réservation', cancelReservation, {
  params: { reservationId: 'reservation-1' },
  allowed: [lucas, josiane, admin],
  refused: [camille, nobody],
})
checkRights('enregistrer un retour', returnLoan, {
  params: { loanId: 'loan-1', day },
  allowed: [josiane, admin],
  refused: [camille, lucas, nobody],
})
checkRights('ajouter un livre', saveBook, {
  params: { values: book },
  allowed: [josiane, admin],
  refused: [camille, nobody],
})
checkRights('retirer un livre', removeBook, {
  params: { id: bookId('Candide') },
  allowed: [josiane, admin],
  refused: [camille, nobody],
})
checkRights('modifier un profil', updateProfile, {
  params: { id: 'lucas', values: lucas },
  allowed: [lucas],
  refused: [camille, josiane, admin, nobody],
})
checkRights('changer un mot de passe', setPassword, {
  params: { id: 'lucas', passwordHash: 'x' },
  allowed: [lucas, admin],
  refused: [camille, josiane, nobody],
})
checkRights('changer un rôle', changeRole, {
  params: { id: 'nathalie', role: 'admin' },
  allowed: [admin],
  refused: [camille, josiane, nobody],
})

test('droits : réserver', () => {
  const state = cancelReservation(seed, { reservationId: 'reservation-1' }, lucas)
  const params = { bookId: bookId('Le Petit Prince'), memberId: 'lucas', day }
  for (const actor of [lucas, josiane, admin]) expect(reserveBook(state, params, actor).reservations).toHaveLength(2)
  for (const actor of [camille, nobody]) expect(() => reserveBook(state, params, actor)).toThrow('ne permet pas')
})
