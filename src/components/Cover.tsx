import { type CSSProperties, useState } from 'react'
import type { Book, Genre } from '../domain/types'

const HUES: Record<Genre, number> = {
  Aventure: 24,
  Classique: 8,
  Conte: 330,
  Fantastique: 275,
  Histoire: 42,
  Jeunesse: 200,
  Mythologie: 188,
  Philosophie: 230,
  Poésie: 345,
  Policier: 215,
  Roman: 152,
  Romance: 352,
  'Science-fiction': 250,
  Théâtre: 2,
}

// La couverture dessinée reste dessous : elle apparaît si l'image manque ou si le réseau est coupé.
export function Cover({ book, size = 'M' }: { book: Book; size?: 'M' | 'L' }) {
  const source =
    book.coverData ||
    (book.cover
      ? `https://covers.openlibrary.org/b/id/${book.cover}-${size}.jpg?default=false`
      : book.isbn && `https://covers.openlibrary.org/b/isbn/${book.isbn}-${size}.jpg?default=false`)
  const [failed, setFailed] = useState('')
  return (
    <div className="cover" style={{ '--hue': HUES[book.genre] } as CSSProperties} aria-hidden="true">
      <span className="cover-title">{book.title}</span>
      <span className="cover-author">{book.author}</span>
      {source && failed !== source && <img src={source} alt="" loading="lazy" onError={() => setFailed(source)} />}
    </div>
  )
}
