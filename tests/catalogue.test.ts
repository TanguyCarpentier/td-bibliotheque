import { describe, expect, test } from 'bun:test'
import { GENRES } from '../src/config'
import { createSeed } from '../src/data/seed'
import { isValidIsbn, saveBook } from '../src/domain/books'
import { availableCopies } from '../src/domain/circulation'
import { RuleError } from '../src/domain/errors'
import { type BookFilters, searchBooks } from '../src/domain/search'
import type { Actor } from '../src/domain/types'

const seed = createSeed('2026-03-02')
const STAFF: Actor = { id: 'josiane', role: 'librarian' }
const values = { title: 'Nouveau', author: 'Autrice', genre: 'Roman', copies: '5', isbn: '', year: '', summary: '' }
const search = (filters: Partial<BookFilters>) =>
  searchBooks(seed.books, { query: '', genre: '', onlyAvailable: false, sort: 'title', ...filters }, (book) =>
    availableCopies(seed, book),
  )

describe('ajout et modification', () => {
  test('deux livres ajoutés coexistent, avec tous leurs exemplaires libres', () => {
    const state = saveBook(saveBook(seed, { values }, STAFF), { values: { ...values, title: 'Autre' } }, STAFF)
    expect(state.books).toHaveLength(seed.books.length + 2)
    expect(state.books[0].id).not.toBe(state.books[1].id)
    expect(availableCopies(state, state.books[0])).toBe(5)
  })
  test('refuse les saisies invalides', () => {
    for (const wrong of [
      { title: ' ' },
      { genre: 'Inconnu' },
      { copies: '0' },
      { copies: '1.5' },
      { isbn: '9782070612759' },
      { isbn: '978-2-07-061275-8' },
    ]) {
      expect(() => saveBook(seed, { values: { ...values, ...wrong } }, STAFF)).toThrow(RuleError)
    }
  })
})

test('la recherche ignore accents et casse, et accepte un ISBN', () => {
  expect(search({ query: 'miserables' }).map((book) => book.title)).toContain('Les Misérables')
  expect(search({ query: '9782070612758' }).map((book) => book.title)).toEqual(['Le Petit Prince'])
  expect(search({ onlyAvailable: true }).map((book) => book.title)).not.toContain('Le Petit Prince')
})

test('les données de départ sont cohérentes', () => {
  expect(new Set(seed.books.map((book) => book.id)).size).toBe(seed.books.length)
  for (const book of seed.books) {
    expect(GENRES).toContain(book.genre)
    if (book.isbn) expect(isValidIsbn(book.isbn)).toBe(true)
  }
})
