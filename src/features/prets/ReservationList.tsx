import { BookRow } from '../../components/BookRow'
import { Button } from '../../components/Button'
import { borrowBook } from '../../domain/circulation'
import { formatDay, today } from '../../domain/dates'
import type { Reservation } from '../../domain/types'
import { bookHref, type PageId } from '../../router'
import { useLookup } from '../../store/useLookup'
import { useAct } from '../messages/feedback'
import { CancelReservation } from './CancelReservation'
import { Contact } from './Contact'

interface ReservationListProps {
  reservations: Reservation[]
  /** Page sur laquelle s'ouvre la fiche du livre. */
  page: PageId
  /** Texte affiché quand la liste est vide. */
  empty?: string
}

export function ReservationList({ reservations, page, empty }: ReservationListProps) {
  const act = useAct()
  const { bookOf, memberOf } = useLookup()
  if (reservations.length === 0) return <p className="empty">{empty}</p>
  return (
    <ul className="rows">
      {reservations.map((item) => {
        const book = bookOf(item)
        const ready = item.status === 'ready'
        const handOver = () =>
          act(
            borrowBook,
            { bookId: item.bookId, memberId: item.memberId, day: today() },
            `Prêt enregistré : ${book.title}.`,
          )
        return (
          <BookRow
            key={item.id}
            book={book}
            href={bookHref(page, book.id)}
            detail={<Contact member={memberOf(item)} />}
            actions={
              <>
                {ready && (
                  <Button aria-label={`Remettre ${book.title}`} onClick={handOver}>
                    Remettre le livre
                  </Button>
                )}
                <CancelReservation reservation={item} title={book.title} />
              </>
            }
          >
            {ready ? (
              <span className="tag tag-ok">À remettre</span>
            ) : (
              <span>En attente depuis le {formatDay(item.createdAt)}</span>
            )}
          </BookRow>
        )
      })}
    </ul>
  )
}
