import type { Book } from './types'

const collator = new Intl.Collator('fr', { sensitivity: 'base', numeric: true })

// « Élise » et « elise », « L’Étranger » et « l'etranger » doivent se retrouver.
export const normalize = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

export function matches(query: string, ...fields: string[]) {
  const words = normalize(query).split(' ').filter(Boolean)
  const text = normalize(fields.join(' '))
  return words.every((word) => text.includes(word))
}

export interface BookFilters {
  query: string
  /** '' = tous les genres. */
  genre: string
  onlyAvailable: boolean
  sort: 'title' | 'author' | 'recent'
}

const sorters: Record<BookFilters['sort'], (a: Book, b: Book) => number> = {
  title: (a, b) => collator.compare(a.title, b.title),
  author: (a, b) => collator.compare(a.author, b.author) || collator.compare(a.title, b.title),
  recent: (a, b) => (b.year ?? -Infinity) - (a.year ?? -Infinity) || collator.compare(a.title, b.title),
}

export function searchBooks(
  books: Book[],
  { query, genre, onlyAvailable, sort }: BookFilters,
  availableOf: (book: Book) => number,
) {
  const isbn = query.replace(/[\s-]/g, '')
  return books
    .filter((book) => !book.archived)
    .filter((book) => !genre || book.genre === genre)
    .filter((book) => !onlyAvailable || availableOf(book) > 0)
    .filter(
      (book) => matches(query, book.title, book.author, book.genre) || (isbn.length >= 5 && book.isbn?.includes(isbn)),
    )
    .sort(sorters[sort])
}
