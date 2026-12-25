// Gestion du fonds : ajout, modification et retrait de livres.
import { GENRES, MAX_COPIES } from '../config'
import { activeLoans, assignFreeCopies, isOpen, usedCopies } from './circulation'
import { RuleError } from './errors'
import { requireStaff } from './rights'
import type { Actor, BookInput, Genre, LibraryState } from './types'

const isGenre = (value: string): value is Genre => (GENRES as readonly string[]).includes(value)

export function isValidIsbn(isbn: string) {
  if (/^\d{13}$/.test(isbn)) {
    return [...isbn].reduce((sum, digit, index) => sum + Number(digit) * (index % 2 ? 3 : 1), 0) % 10 === 0
  }
  if (/^\d{9}[\dX]$/.test(isbn)) {
    return (
      [...isbn].reduce((sum, digit, index) => sum + (digit === 'X' ? 10 : Number(digit)) * (10 - index), 0) % 11 === 0
    )
  }
  return false
}

export function saveBook(
  state: LibraryState,
  { id, values }: { id?: string; values: BookInput },
  actor: Actor,
): LibraryState {
  requireStaff(actor)
  const title = values.title.trim()
  const author = values.author.trim()
  const isbn = (values.isbn ?? '').replace(/[\s-]/g, '').toUpperCase()
  const copies = Number(values.copies)
  const year = (values.year ?? '').trim() === '' ? null : Number(values.year)

  if (!title || !author) throw new RuleError('Le titre et l’auteur sont obligatoires.')
  if (!isGenre(values.genre)) throw new RuleError('Choisissez un genre.')
  if (year !== null && (!Number.isInteger(year) || year > new Date().getFullYear() + 1)) {
    throw new RuleError('L’année n’est pas valide.')
  }
  if (!Number.isInteger(copies) || copies < 1 || copies > MAX_COPIES) {
    throw new RuleError(`Indiquez entre 1 et ${MAX_COPIES} exemplaires.`)
  }
  if (isbn && !isValidIsbn(isbn)) throw new RuleError('Cet ISBN n’est pas valide : vérifiez les chiffres saisis.')
  if (isbn && state.books.some((book) => book.id !== id && !book.archived && book.isbn === isbn)) {
    throw new RuleError('Un livre du catalogue porte déjà cet ISBN.')
  }

  const fields = {
    title,
    author,
    year,
    genre: values.genre,
    copies,
    isbn,
    summary: (values.summary ?? '').trim(),
    coverData: values.coverData ?? '',
  }
  if (!id) return { ...state, books: [{ id: crypto.randomUUID(), ...fields }, ...state.books] }

  const current = state.books.find((book) => book.id === id && !book.archived)
  if (!current) throw new RuleError('Ce livre n’est plus au catalogue.')
  const used = usedCopies(state).get(id) ?? 0
  if (copies < used)
    throw new RuleError(`${used} exemplaire(s) sont prêtés ou mis de côté : impossible de descendre en dessous.`)
  // La couverture Open Library est liée à l'ISBN : s'il change, elle ne vaut plus.
  const cover = current.isbn === isbn ? current.cover : undefined
  const books = state.books.map((book) => (book.id === id ? { ...book, ...fields, cover } : book))
  return assignFreeCopies({ ...state, books }, id)
}

// Le livre est archivé et non effacé, pour que l'historique des prêts garde son titre.
export function removeBook(state: LibraryState, { id }: { id: string }, actor: Actor): LibraryState {
  requireStaff(actor)
  if (activeLoans(state).some((loan) => loan.bookId === id)) {
    throw new RuleError('Ce livre est actuellement prêté : enregistrez d’abord son retour.')
  }
  if (state.reservations.some((item) => item.bookId === id && isOpen(item))) {
    throw new RuleError('Ce livre est réservé : annulez d’abord les réservations.')
  }
  return { ...state, books: state.books.map((book) => (book.id === id ? { ...book, archived: true } : book)) }
}
