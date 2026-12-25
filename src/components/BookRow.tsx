import type { ReactNode } from 'react'
import type { Book } from '../domain/types'
import { Cover } from './Cover'

interface BookRowProps {
  book: Book
  href: string
  /** État du prêt ou de la réservation. */
  children: ReactNode
  /** Ligne sous le titre : l'auteur, ou l'adhérent à contacter. */
  detail?: ReactNode
  actions?: ReactNode
}

// Une ligne de liste pour un livre prêté ou réservé, côté adhérent comme côté équipe.
export function BookRow({ book, href, detail, children, actions }: BookRowProps) {
  return (
    <li>
      <Cover book={book} />
      <div className="row-main">
        <a className="row-title" href={href}>
          {book.title}
        </a>
        {detail && <span className="muted">{detail}</span>}
        {children}
      </div>
      {actions && <div className="actions">{actions}</div>}
    </li>
  )
}
