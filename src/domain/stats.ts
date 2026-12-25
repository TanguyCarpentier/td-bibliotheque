import { activeLoans, isOpen, lateDays, usedCopies } from './circulation'
import type { IsoDay, LibraryState } from './types'

export function libraryStats(state: LibraryState, day: IsoDay) {
  const books = state.books.filter((book) => !book.archived)
  const loans = activeLoans(state)
  const used = usedCopies(state)
  const copies = books.reduce((sum, book) => sum + book.copies, 0)

  const count = <T>(items: T[], keyOf: (item: T) => string) => {
    const totals = new Map<string, number>()
    for (const item of items) totals.set(keyOf(item), (totals.get(keyOf(item)) ?? 0) + 1)
    return [...totals].sort((a, b) => b[1] - a[1])
  }

  return {
    titles: books.length,
    copies,
    available: books.reduce((sum, book) => sum + book.copies - (used.get(book.id) ?? 0), 0),
    members: state.users.filter((user) => user.role === 'member').length,
    activeLoans: loans.length,
    lateLoans: loans.filter((loan) => lateDays(loan, day) > 0).length,
    totalLoans: state.loans.length,
    openReservations: state.reservations.filter(isOpen).length,
    byGenre: count(books, (book) => book.genre),
    mostBorrowed: count(state.loans, (loan) => loan.bookId)
      .slice(0, 5)
      .map(([bookId, total]): [string, number] => [
        state.books.find((book) => book.id === bookId)?.title ?? 'Livre retiré',
        total,
      ]),
  }
}
