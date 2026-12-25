import { describe, expect, test } from 'bun:test'
import { removeBook, saveBook } from '../src/domain/books.js'
import {
  availableCopies, borrowBook, cancelReservation, lateDays, memberLoans, memberReservations, reserveBook, returnLoan,
} from '../src/domain/circulation.js'
import { RuleError } from '../src/domain/errors.js'

const DAY = '2026-03-02'
const book = (id, copies = 1) => ({ id, title: id, author: 'Auteur', genre: 'Roman', copies, isbn: '', summary: '' })
const library = () => ({
  books: [book('a'), book('b', 2), ...[1, 2, 3, 4, 5].map((n) => book(`x${n}`))],
  users: ['ana', 'bob', 'cleo'].map((id) => ({ id, role: 'member' })).concat({ id: 'josiane', role: 'librarian' }),
  loans: [],
  reservations: [],
})
const STAFF = { id: 'josiane', role: 'librarian' }
const borrow = (state, bookId, memberId) => borrowBook(state, { bookId, memberId, day: DAY }, STAFF)
const reserve = (state, bookId, memberId) => reserveBook(state, { bookId, memberId, day: DAY }, STAFF)
const giveBack = (state, bookId) =>
  returnLoan(state, { loanId: state.loans.find((loan) => loan.bookId === bookId && !loan.returnedAt).id, day: DAY }, STAFF)
const free = (state, id) => availableCopies(state, state.books.find((item) => item.id === id))

describe('prêt', () => {
  test('occupe un exemplaire pour 14 jours, sans modifier l’état reçu', () => {
    const before = library()
    const after = borrow(before, 'b', 'ana')
    expect(after.loans[0].dueAt).toBe('2026-03-16')
    expect(free(after, 'b')).toBe(1)
    expect(before.loans).toHaveLength(0)
  })
  test('refuse le même livre deux fois', () => {
    expect(() => borrow(borrow(library(), 'b', 'ana'), 'b', 'ana')).toThrow(RuleError)
  })
  test('refuse un livre sans exemplaire libre', () => {
    expect(() => borrow(borrow(library(), 'a', 'ana'), 'a', 'bob')).toThrow('Aucun exemplaire')
  })
  test('refuse un sixième emprunt', () => {
    const state = [1, 2, 3, 4, 5].reduce((current, n) => borrow(current, `x${n}`, 'ana'), library())
    expect(() => borrow(state, 'a', 'ana')).toThrow('Limite atteinte')
  })
  test('refuse un emprunteur qui n’est pas adhérent', () => {
    expect(() => borrow(library(), 'a', 'josiane')).toThrow(RuleError)
  })
  test('compte les jours de retard à partir du lendemain', () => {
    const loan = { dueAt: DAY, returnedAt: null }
    expect(lateDays(loan, DAY)).toBe(0)
    expect(lateDays(loan, '2026-03-03')).toBe(1)
  })
})

describe('réservation', () => {
  const queued = () => reserve(reserve(borrow(library(), 'a', 'ana'), 'a', 'bob'), 'a', 'cleo')

  test('refusée si le livre est disponible, déjà réservé ou déjà emprunté', () => {
    expect(() => reserve(library(), 'a', 'bob')).toThrow('disponible')
    expect(() => reserve(queued(), 'a', 'bob')).toThrow('déjà réservé')
    expect(() => reserve(queued(), 'a', 'ana')).toThrow('déjà emprunté')
  })
  test('au retour, le livre est gardé pour le premier de la file', () => {
    const state = giveBack(queued(), 'a')
    expect(memberReservations(state, 'bob')[0].status).toBe('ready')
    expect(memberReservations(state, 'cleo')[0].status).toBe('waiting')
    expect(() => borrow(state, 'a', 'cleo')).toThrow('Aucun exemplaire')
    const lent = borrow(state, 'a', 'bob')
    expect(memberLoans(lent, 'bob')).toHaveLength(1)
    expect(memberReservations(lent, 'bob')).toHaveLength(0)
  })
  test('une annulation fait passer au suivant', () => {
    const state = giveBack(queued(), 'a')
    const next = cancelReservation(state, { reservationId: memberReservations(state, 'bob')[0].id }, STAFF)
    expect(memberReservations(next, 'cleo')[0].status).toBe('ready')
  })
  test('un exemplaire ajouté sert la file d’attente', () => {
    const next = saveBook(queued(), { id: 'a', values: { ...book('a'), copies: '2' } }, STAFF)
    expect(memberReservations(next, 'bob')[0].status).toBe('ready')
  })
})

test('un retour ne s’enregistre qu’une fois', () => {
  const state = giveBack(borrow(library(), 'a', 'ana'), 'a')
  expect(() => returnLoan(state, { loanId: state.loans[0].id, day: DAY }, STAFF)).toThrow('déjà enregistré')
})

test('un livre prêté ou réservé ne peut pas être retiré', () => {
  const lent = borrow(library(), 'a', 'ana')
  expect(() => removeBook(lent, { id: 'a' }, STAFF)).toThrow('prêté')
  expect(() => removeBook(giveBack(reserve(lent, 'a', 'bob'), 'a'), { id: 'a' }, STAFF)).toThrow('réservé')
  expect(removeBook(giveBack(lent, 'a'), { id: 'a' }, STAFF).books[0].archived).toBe(true)
})
