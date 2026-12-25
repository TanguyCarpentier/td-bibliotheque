// Prêts, retours et réservations.
// Fonctions pures : (état, paramètres, personne connectée) => nouvel état, ou RuleError si une règle l'interdit.
// Le nombre d'exemplaires disponibles n'est jamais stocké : il se déduit des prêts.
import { LOAN_DAYS, MAX_LOANS, MAX_RESERVATIONS } from '../config'
import { addDays, daysBetween } from './dates'
import { RuleError } from './errors'
import { requireSelfOrStaff, requireStaff } from './rights'
import type { Actor, Book, IsoDay, LibraryState, Loan, Reservation } from './types'

interface LoanRequest {
  bookId: string
  memberId: string
  day: IsoDay
}

const isActive = (loan: Loan) => !loan.returnedAt
export const isOpen = (reservation: Reservation) => reservation.status === 'waiting' || reservation.status === 'ready'

export const activeLoans = (state: LibraryState) => state.loans.filter(isActive)
export const memberLoans = (state: LibraryState, memberId: string) =>
  activeLoans(state).filter((loan) => loan.memberId === memberId)
export const memberReservations = (state: LibraryState, memberId: string) =>
  state.reservations.filter((item) => item.memberId === memberId && isOpen(item))

export const lateDays = (loan: Pick<Loan, 'dueAt' | 'returnedAt'>, day: IsoDay) =>
  loan.returnedAt ? 0 : Math.max(0, daysBetween(loan.dueAt, day))

// Nombre d'exemplaires occupés (prêtés ou mis de côté) par livre.
export function usedCopies(state: LibraryState) {
  const used = new Map<string, number>()
  const add = (bookId: string) => used.set(bookId, (used.get(bookId) ?? 0) + 1)
  for (const loan of activeLoans(state)) add(loan.bookId)
  for (const item of state.reservations) if (item.status === 'ready') add(item.bookId)
  return used
}

export const availableCopies = (state: LibraryState, book: Book) =>
  Math.max(0, book.copies - (usedCopies(state).get(book.id) ?? 0))

export const waitingQueue = (state: LibraryState, bookId: string) =>
  state.reservations.filter((item) => item.bookId === bookId && item.status === 'waiting')

function findBook(state: LibraryState, bookId: string) {
  const book = state.books.find((item) => item.id === bookId && !item.archived)
  if (!book) throw new RuleError('Ce livre n’est plus au catalogue.')
  return book
}

function findMember(state: LibraryState, memberId: string) {
  const member = state.users.find((item) => item.id === memberId && item.role === 'member')
  if (!member) throw new RuleError('Choisissez un adhérent.')
  return member
}

// Met de côté les exemplaires libres pour les premières réservations en attente.
export function assignFreeCopies(state: LibraryState, bookId: string): LibraryState {
  const book = state.books.find((item) => item.id === bookId)
  if (!book) return state
  const served = new Set(
    waitingQueue(state, bookId)
      .slice(0, availableCopies(state, book))
      .map((item) => item.id),
  )
  if (!served.size) return state
  return {
    ...state,
    reservations: state.reservations.map((item) => (served.has(item.id) ? { ...item, status: 'ready' } : item)),
  }
}

// Le prêt se fait à l'accueil, livre en main. À distance, l'adhérent réserve.
export function borrowBook(state: LibraryState, { bookId, memberId, day }: LoanRequest, actor: Actor): LibraryState {
  requireStaff(actor)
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

export function returnLoan(
  state: LibraryState,
  { loanId, day }: { loanId: string; day: IsoDay },
  actor: Actor,
): LibraryState {
  requireStaff(actor)
  const loan = state.loans.find((item) => item.id === loanId)
  if (!loan || loan.returnedAt) throw new RuleError('Ce retour est déjà enregistré.')
  const loans = state.loans.map((item) => (item.id === loanId ? { ...item, returnedAt: day } : item))
  return assignFreeCopies({ ...state, loans }, loan.bookId)
}

// Raison pour laquelle ce prêt ne peut pas être prolongé, ou null s'il peut l'être.
export function extensionRefusal(state: LibraryState, loan: Loan, day: IsoDay) {
  if (loan.returnedAt) return 'Ce livre est déjà rendu.'
  if (loan.extended) return 'Ce prêt a déjà été prolongé une fois.'
  if (lateDays(loan, day) > 0) return 'Ce livre est en retard : il ne peut plus être prolongé.'
  if (waitingQueue(state, loan.bookId).length > 0) return 'Une autre personne attend ce livre.'
  return null
}

export function extendLoan(
  state: LibraryState,
  { loanId, day }: { loanId: string; day: IsoDay },
  actor: Actor,
): LibraryState {
  const loan = state.loans.find((item) => item.id === loanId)
  if (!loan) throw new RuleError('Ce prêt n’existe pas.')
  requireSelfOrStaff(actor, loan.memberId)
  const refusal = extensionRefusal(state, loan, day)
  if (refusal) throw new RuleError(refusal)
  const extended = { ...loan, dueAt: addDays(loan.dueAt, LOAN_DAYS), extended: true }
  return { ...state, loans: state.loans.map((item) => (item.id === loanId ? extended : item)) }
}

// Un livre disponible est mis de côté tout de suite. Sinon, l'adhérent entre dans la file d'attente.
export function reserveBook(state: LibraryState, { bookId, memberId, day }: LoanRequest, actor: Actor): LibraryState {
  requireSelfOrStaff(actor, memberId)
  const book = findBook(state, bookId)
  findMember(state, memberId)
  if (memberLoans(state, memberId).some((loan) => loan.bookId === bookId)) {
    throw new RuleError('Ce livre est déjà emprunté par cet adhérent.')
  }
  const reservations = memberReservations(state, memberId)
  if (reservations.some((item) => item.bookId === bookId)) {
    throw new RuleError('Ce livre est déjà réservé par cet adhérent.')
  }
  if (reservations.length >= MAX_RESERVATIONS) {
    throw new RuleError(`Limite atteinte : ${MAX_RESERVATIONS} réservations à la fois.`)
  }
  const status = availableCopies(state, book) > 0 ? 'ready' : 'waiting'
  return {
    ...state,
    reservations: [...state.reservations, { id: crypto.randomUUID(), bookId, memberId, createdAt: day, status }],
  }
}

export function cancelReservation(
  state: LibraryState,
  { reservationId }: { reservationId: string },
  actor: Actor,
): LibraryState {
  const reservation = state.reservations.find((item) => item.id === reservationId)
  if (!reservation) throw new RuleError('Cette réservation n’existe pas.')
  requireSelfOrStaff(actor, reservation.memberId)
  if (!isOpen(reservation)) throw new RuleError('Cette réservation est déjà close.')
  const reservations = state.reservations.map((item) =>
    item.id === reservationId ? { ...item, status: 'cancelled' as const } : item,
  )
  return assignFreeCopies({ ...state, reservations }, reservation.bookId)
}
