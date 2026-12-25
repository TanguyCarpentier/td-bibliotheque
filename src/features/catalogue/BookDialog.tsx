import { useState } from 'react'
import { Cover } from '../../components/Cover'
import { Dialog } from '../../components/Dialog'
import { availableCopies, waitingQueue } from '../../domain/circulation'
import { plural } from '../../domain/text'
import type { Book, User } from '../../domain/types'
import { useLibrary } from '../../store/store'
import { BookForm } from './BookForm'
import { MemberActions } from './MemberActions'
import { StaffActions } from './StaffActions'

interface BookDialogProps {
  book: Book
  user: User
  onClose: () => void
}

const formatYear = (year: number) => (year < 0 ? `${-year} av. J.-C.` : String(year))

export function BookDialog({ book, user, onClose }: BookDialogProps) {
  const { state } = useLibrary()
  const [editing, setEditing] = useState(false)

  if (editing) {
    const stopEditing = () => setEditing(false)
    return (
      <Dialog label={`Modifier ${book.title}`} guardInput onClose={stopEditing}>
        <BookForm book={book} onClose={stopEditing} />
      </Dialog>
    )
  }

  const free = availableCopies(state, book)
  const waiting = waitingQueue(state, book.id).length
  const facts = [book.genre, book.year !== null && formatYear(book.year), book.isbn && `ISBN ${book.isbn}`]

  return (
    <Dialog label={book.title} onClose={onClose}>
      <div className="book-details">
        <Cover book={book} size="L" />
        <div>
          <h2>{book.title}</h2>
          <p>{book.author}</p>
          <p className="muted">{facts.filter(Boolean).join(' · ')}</p>
          {book.summary && <p>{book.summary}</p>}
          <p>
            <strong>
              {free > 0
                ? `${plural(free, 'exemplaire disponible', 'exemplaires disponibles')} sur ${book.copies}`
                : 'Aucun exemplaire disponible'}
            </strong>
            {waiting > 0 && `, ${plural(waiting, 'personne')} en attente`}
          </p>
          {user.role === 'member' ? (
            <MemberActions book={book} user={user} free={free} />
          ) : (
            <StaffActions book={book} onEdit={() => setEditing(true)} onRemoved={onClose} />
          )}
        </div>
      </div>
    </Dialog>
  )
}
