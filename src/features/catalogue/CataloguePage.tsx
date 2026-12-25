import { useDeferredValue, useMemo, useState } from 'react'
import { Button } from '../../components/Button'
import { Dialog } from '../../components/Dialog'
import { usedCopies } from '../../domain/circulation'
import { type BookFilters, searchBooks } from '../../domain/search'
import { plural } from '../../domain/text'
import type { Book, User } from '../../domain/types'
import { bookHref } from '../../router'
import { useLibrary } from '../../store/store'
import { BookCard } from './BookCard'
import { BookForm } from './BookForm'
import { CatalogueFilters } from './CatalogueFilters'

const PAGE_SIZE = 24
const NO_FILTER: BookFilters = { query: '', genre: '', onlyAvailable: false, sort: 'title' }

export function CataloguePage({ user }: { user: User }) {
  const { state } = useLibrary()
  const [filters, setFilters] = useState(NO_FILTER)
  const [shown, setShown] = useState(PAGE_SIZE)
  const [adding, setAdding] = useState(false)
  const deferred = useDeferredValue(filters)

  const { books, availableOf } = useMemo(() => {
    const used = usedCopies(state)
    const free = (book: Book) => Math.max(0, book.copies - (used.get(book.id) ?? 0))
    return { books: searchBooks(state.books, deferred, free), availableOf: free }
  }, [state, deferred])

  const genres = useMemo(() => {
    const present = state.books.filter((book) => !book.archived).map((book) => book.genre)
    return [...new Set(present)].sort((a, b) => a.localeCompare(b, 'fr'))
  }, [state.books])

  const update = (change: Partial<BookFilters>) => {
    setFilters({ ...filters, ...change })
    setShown(PAGE_SIZE)
  }

  return (
    <>
      <div className="page-head">
        <h1>Catalogue</h1>
        {user.role !== 'member' && <Button onClick={() => setAdding(true)}>Ajouter un livre</Button>}
      </div>

      <CatalogueFilters filters={filters} genres={genres} onChange={update} />

      <p className="muted" role="status">
        {plural(books.length, 'livre')}
      </p>

      {books.length === 0 && (
        <div className="empty">
          <p>Aucun livre ne correspond à cette recherche.</p>
          <Button variant="quiet" onClick={() => update(NO_FILTER)}>
            Effacer les filtres
          </Button>
        </div>
      )}

      <ul className="book-grid">
        {books.slice(0, shown).map((book) => (
          <li key={book.id}>
            <BookCard book={book} href={bookHref('catalogue', book.id)} available={availableOf(book) > 0} />
          </li>
        ))}
      </ul>

      {books.length > shown && (
        <Button variant="quiet" className="load-more" onClick={() => setShown(shown + PAGE_SIZE)}>
          Afficher plus de livres ({books.length - shown} restants)
        </Button>
      )}

      {adding && (
        <Dialog label="Ajouter un livre" guardInput onClose={() => setAdding(false)}>
          <BookForm onClose={() => setAdding(false)} />
        </Dialog>
      )}
    </>
  )
}
