// Prêts, retours et réservations.
// Fonctions pures : (état, paramètres, personne connectée) => nouvel état, ou RuleError si une règle l'interdit.
// Le nombre d'exemplaires disponibles n'est jamais stocké : il se déduit des prêts.
import { LOAN_DAYS, MAX_LOANS } from '../config.js'
import { addDays, daysBetween } from './dates.js'
import { RuleError } from './errors.js'
import { requireSelfOrStaff, requireStaff } from './rights.js'

const isActive = (loan) => !loan.returnedAt
export const isOpen = (reservation) => reservation.status === 'waiting' || reservation.status === 'ready'

export const activeLoans = (state) => state.loans.filter(isActive)
export const memberLoans = (state, memberId) => activeLoans(state).filter((loan) => loan.memberId === memberId)
export const memberReservations = (state, memberId) =>
  state.reservations.filter((item) => item.memberId === memberId && isOpen(item))

export const lateDays = (loan, day) =>
  loan.returnedAt ? 0 : Math.max(0, daysBetween(loan.dueAt, day))

// Nombre d'exemplaires occupés (prêtés ou mis de côté) par livre.
export function usedCopies(state) {
  const used = new Map()
  const add = (bookId) => used.set(bookId, (used.get(bookId) ?? 0) + 1)
  activeLoans(state).forEach((loan) => add(loan.bookId))
  state.reservations.filter((item) => item.status === 'ready').forEach((item) => add(item.bookId))
  return used
}

export const availableCopies = (state, book) =>
  Math.max(0, book.copies - (usedCopies(state).get(book.id) ?? 0))

export const waitingQueue = (state, bookId) =>
  state.reservations.filter((item) => item.bookId === bookId && item.status === 'waiting')

function findBook(state, bookId) {
  const book = state.books.find((item) => item.id === bookId && !item.archived)
  if (!book) throw new RuleError('Ce livre n’est plus au catalogue.')
  return book
}

function findMember(state, memberId) {
  const member = state.users.find((item) => item.id === memberId && item.role === 'member')
  if (!member) throw new RuleError('Choisissez un adhérent.')
  return member
}

// Met de côté les exemplaires libres pour les premières réservations en attente.
export function assignFreeCopies(state, bookId) {
  const book = state.books.find((item) => item.id === bookId)
  if (!book) return state
  const served = new Set(
    waitingQueue(state, bookId).slice(0, availableCopies(state, book)).map((item) => item.id),
  )
  if (!served.size) return state
  return {
    ...state,
    reservations: state.reservations.map((item) => (served.has(item.id) ? { ...item, status: 'ready' } : item)),
  }
}

export function borrowBook(state, { bookId, memberId, day }, actor) {
  requireSelfOrStaff(actor, memberId)
  const book = findBook(state, bookId)
  findMember(state, memberId)
  const loans = memberLoans(state, memberId)
  if (loans.some((loan) => loan.bookId === bookId)) throw new RuleError('Ce livre est déjà emprunté par cet adhérent.')
  if (loans.length >= MAX_LOANS) throw new RuleError(`Limite atteinte : ${MAX_LOANS} emprunts à la fois.`)
  const reservation = memberReservations(state, memberId).find((item) => item.bookId === bookId)
  if (reservation?.status !== 'ready' && availableCopies(state, book) === 0) {
    throw new RuleError('Aucun exemplaire n’est disponible.')
  }
  return {
    ...state,
    loans: [
      { id: crypto.randomUUID(), bookId, memberId, borrowedAt: day, dueAt: addDays(day, LOAN_DAYS), returnedAt: null },
      ...state.loans,
    ],
    reservations: reservation
      ? state.reservations.map((item) => (item.id === reservation.id ? { ...item, status: 'done' } : item))
      : state.reservations,
  }
}

export function returnLoan(state, { loanId, day }, actor) {
  requireStaff(actor)
  const loan = state.loans.find((item) => item.id === loanId)
  if (!loan || loan.returnedAt) throw new RuleError('Ce retour est déjà enregistré.')
  const loans = state.loans.map((item) => (item.id === loanId ? { ...item, returnedAt: day } : item))
  return assignFreeCopies({ ...state, loans }, loan.bookId)
}

export function reserveBook(state, { bookId, memberId, day }, actor) {
  requireSelfOrStaff(actor, memberId)
  const book = findBook(state, bookId)
  findMember(state, memberId)
  if (memberLoans(state, memberId).some((loan) => loan.bookId === bookId)) {
    throw new RuleError('Ce livre est déjà emprunté par cet adhérent.')
  }
  if (memberReservations(state, memberId).some((item) => item.bookId === bookId)) {
    throw new RuleError('Ce livre est déjà réservé par cet adhérent.')
  }
  if (availableCopies(state, book) > 0) throw new RuleError('Ce livre est disponible : il peut être emprunté tout de suite.')
  return {
    ...state,
    reservations: [
      ...state.reservations,
      { id: crypto.randomUUID(), bookId, memberId, createdAt: day, status: 'waiting' },
    ],
  }
}

export function cancelReservation(state, { reservationId }, actor) {
  const reservation = state.reservations.find((item) => item.id === reservationId)
  requireSelfOrStaff(actor, reservation?.memberId)
  if (!reservation || !isOpen(reservation)) throw new RuleError('Cette réservation est déjà close.')
  const reservations = state.reservations.map((item) =>
    item.id === reservationId ? { ...item, status: 'cancelled' } : item)
  return assignFreeCopies({ ...state, reservations }, reservation.bookId)
}
