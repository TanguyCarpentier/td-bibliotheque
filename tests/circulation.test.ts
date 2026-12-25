import { describe, expect, test } from 'bun:test'
import { removeBook, saveBook } from '../src/domain/books'
import {
  availableCopies,
  borrowBook,
  cancelReservation,
  extendLoan,
  lateDays,
  memberLoans,
  memberReservations,
  reserveBook,
  returnLoan,
} from '../src/domain/circulation'
import { RuleError } from '../src/domain/errors'
import type { Actor, Book, LibraryState, Role, User } from '../src/domain/types'
import { must } from './must'

const DAY = '2026-03-02'
const account = (id: string, role: Role): User => ({
  id,
  role,
  firstName: id,
  lastName: id,
  username: id,
  email: `${id}@email.fr`,
  phone: '',
  address: '',
  birthDate: '',
  passwordHash: '',
})
const book = (id: string, copies = 1): Book => ({
  id,
  title: id,
  author: 'Auteur',
  year: null,
  genre: 'Roman',
  copies,
  isbn: '',
  summary: '',
})
const library = (): LibraryState => ({
  books: [book('a'), book('b', 2), ...[1, 2, 3, 4, 5].map((n) => book(`x${n}`))],
  users: [...['ana', 'bob', 'cleo'].map((id) => account(id, 'member')), account('josiane', 'librarian')],
  loans: [],
  reservations: [],
})
const STAFF: Actor = { id: 'josiane', role: 'librarian' }
const borrow = (state: LibraryState, bookId: string, memberId: string) =>
  borrowBook(state, { bookId, memberId, day: DAY }, STAFF)
const reserve = (state: LibraryState, bookId: string, memberId: string) =>
  reserveBook(state, { bookId, memberId, day: DAY }, STAFF)
const giveBack = (state: LibraryState, bookId: string) =>
  returnLoan(
    state,
    { loanId: must(state.loans.find((loan) => loan.bookId === bookId && !loan.returnedAt)).id, day: DAY },
    STAFF,
  )
const free = (state: LibraryState, id: string) =>
  availableCopies(state, must(state.books.find((item) => item.id === id)))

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

  test('un livre disponible est mis de côté tout de suite', () => {
    const state = reserve(library(), 'a', 'bob')
    expect(memberReservations(state, 'bob')[0].status).toBe('ready')
    expect(free(state, 'a')).toBe(0)
    expect(() => borrow(state, 'a', 'ana')).toThrow('Aucun exemplaire')
  })
  test('refuse une sixième réservation', () => {
    const state = [1, 2, 3, 4, 5].reduce((current, n) => reserve(current, `x${n}`, 'ana'), library())
    expect(() => reserve(state, 'a', 'ana')).toThrow('Limite atteinte')
  })
  test('refusée si le livre est déjà réservé ou déjà emprunté', () => {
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
    const next = saveBook(
      queued(),
      { id: 'a', values: { title: 'a', author: 'Auteur', genre: 'Roman', copies: '2' } },
      STAFF,
    )
    expect(memberReservations(next, 'bob')[0].status).toBe('ready')
  })
})

describe('prolongation', () => {
  const extend = (state: LibraryState, day = DAY) => extendLoan(state, { loanId: state.loans[0].id, day }, STAFF)

  test('ajoute 14 jours à la date de retour, une seule fois', () => {
    const state = extend(borrow(library(), 'a', 'ana'))
    expect(state.loans[0].dueAt).toBe('2026-03-30')
    expect(() => extend(state)).toThrow('déjà été prolongé')
  })
  test('possible le dernier jour, refusée dès le premier jour de retard', () => {
    const state = borrow(library(), 'a', 'ana')
    expect(extend(state, '2026-03-16').loans[0].dueAt).toBe('2026-03-30')
    expect(() => extend(state, '2026-03-17')).toThrow('en retard')
  })
  test('refusée si quelqu’un attend le livre ou s’il est rendu', () => {
    const state = borrow(library(), 'a', 'ana')
    expect(() => extend(reserve(state, 'a', 'bob'))).toThrow('attend ce livre')
    expect(() => extend(giveBack(state, 'a'))).toThrow('déjà rendu')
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
