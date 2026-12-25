import { useDeferredValue, useMemo, useState } from 'react'
import { usedCopies } from '../domain/circulation.js'
import { searchBooks } from '../domain/search.js'
import { bookHref, navigate } from '../router.js'
import { useLibrary } from '../store/store.js'
import { Cover } from '../ui/Cover.jsx'
import { Dialog } from '../ui/Dialog.jsx'
import { plural } from '../ui/DueDate.jsx'
import { BookForm } from './BookForm.jsx'

const PAGE_SIZE = 24
const NO_FILTER = { query: '', genre: '', onlyAvailable: false, sort: 'title' }

export function CataloguePage({ user }) {
  const { state } = useLibrary()
  const [filters, setFilters] = useState(NO_FILTER)
  const [shown, setShown] = useState(PAGE_SIZE)
  const [adding, setAdding] = useState(false)
  const deferred = useDeferredValue(filters)

  const { books, availableOf } = useMemo(() => {
    const used = usedCopies(state)
    const free = (book) => Math.max(0, book.copies - (used.get(book.id) ?? 0))
    return { books: searchBooks(state.books, deferred, free), availableOf: free }
  }, [state, deferred])

  const genres = useMemo(
    () => [...new Set(state.books.filter((book) => !book.archived).map((book) => book.genre))].sort((a, b) => a.localeCompare(b, 'fr')),
    [state.books])

  const update = (change) => {
    setFilters({ ...filters, ...change })
    setShown(PAGE_SIZE)
  }

  return (
    <>
      <div className="page-head">
        <h1>Catalogue</h1>
        {user.role !== 'member' && <button type="button" className="button" onClick={() => setAdding(true)}>Ajouter un livre</button>}
      </div>

      <form className="filters" role="search" onSubmit={(event) => event.preventDefault()}>
        <label className="field filter-query">
          <span>Titre, auteur ou ISBN</span>
          <input type="search" value={filters.query} onChange={(event) => update({ query: event.target.value })} />
        </label>
        <label className="field">
          <span>Genre</span>
          <select value={filters.genre} onChange={(event) => update({ genre: event.target.value })}>
            <option value="">Tous</option>
            {genres.map((genre) => <option key={genre}>{genre}</option>)}
          </select>
        </label>
        <label className="field">
          <span>Trier par</span>
          <select value={filters.sort} onChange={(event) => update({ sort: event.target.value })}>
            <option value="title">Titre</option>
            <option value="author">Auteur</option>
            <option value="recent">Plus récents</option>
          </select>
        </label>
        <label className="check">
          <input type="checkbox" checked={filters.onlyAvailable} onChange={(event) => update({ onlyAvailable: event.target.checked })} />
          Disponibles seulement
        </label>
      </form>

      <p className="muted" role="status">{plural(books.length, 'livre')}</p>

      {books.length === 0 && (
        <div className="empty">
          <p>Aucun livre ne correspond à cette recherche.</p>
          <button type="button" className="button button-quiet" onClick={() => update(NO_FILTER)}>Effacer les filtres</button>
        </div>
      )}

      <ul className="book-grid">
        {books.slice(0, shown).map((book) => {
          const free = availableOf(book)
          return (
            <li key={book.id}>
              <a href={bookHref('catalogue', book.id)}>
                <Cover book={book} />
                <strong>{book.title}</strong>
                <span className="muted">{book.author}</span>
                <span className={free ? 'availability' : 'availability availability-none'}>{free ? 'Disponible' : 'Emprunté'}</span>
              </a>
            </li>
          )
        })}
      </ul>

      {books.length > shown && (
        <button type="button" className="button button-quiet load-more" onClick={() => setShown(shown + PAGE_SIZE)}>
          Afficher plus de livres ({books.length - shown} restants)
        </button>
      )}

      {adding && (
        <Dialog label="Ajouter un livre" onClose={() => setAdding(false)}>
          <BookForm onDone={() => { setAdding(false); navigate('catalogue') }} onCancel={() => setAdding(false)} />
        </Dialog>
      )}
    </>
  )
}
