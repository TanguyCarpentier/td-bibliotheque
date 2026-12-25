import { Cover } from '../../components/Cover'
import type { Book } from '../../domain/types'

interface BookCardProps {
  book: Book
  href: string
  available: boolean
}

export function BookCard({ book, href, available }: BookCardProps) {
  return (
    <a href={href}>
      <Cover book={book} />
      <strong>{book.title}</strong>
      <span className="muted">{book.author}</span>
      <span className={available ? 'availability' : 'availability availability-none'}>
        {available ? 'Disponible' : 'Emprunté'}
      </span>
    </a>
  )
}
