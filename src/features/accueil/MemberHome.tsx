import { BookRow } from '../../components/BookRow'
import { ButtonLink } from '../../components/Button'
import { DueDate } from '../../components/DueDate'
import { MAX_LOANS } from '../../config'
import { memberLoans, memberReservations, waitingQueue } from '../../domain/circulation'
import { formatDay } from '../../domain/dates'
import { plural } from '../../domain/text'
import type { Loan, Reservation, User } from '../../domain/types'
import { bookHref } from '../../router'
import { useLibrary } from '../../store/store'
import { useLookup } from '../../store/useLookup'
import { CancelReservation } from '../prets/CancelReservation'
import { ExtendLoan } from '../prets/ExtendLoan'

export function MemberHome({ user }: { user: User }) {
  const { state } = useLibrary()
  const loans = memberLoans(state, user.id).sort((a, b) => a.dueAt.localeCompare(b.dueAt))
  const left = MAX_LOANS - loans.length

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Bonjour {user.firstName}</h1>
          <p className="muted">
            {left > 0
              ? `Vous pouvez encore emprunter ${plural(left, 'livre')}.`
              : `Vous avez atteint la limite de ${MAX_LOANS} emprunts.`}
          </p>
        </div>
        <ButtonLink href="#/catalogue">Chercher un livre</ButtonLink>
      </div>
      <MyLoans loans={loans} />
      <MyReservations reservations={memberReservations(state, user.id)} />
      <MyHistory loans={state.loans.filter((loan) => loan.memberId === user.id && loan.returnedAt)} />
    </>
  )
}

function MyLoans({ loans }: { loans: Loan[] }) {
  const { bookOf } = useLookup()
  return (
    <section>
      <h2>Mes emprunts</h2>
      {loans.length === 0 ? (
        <p className="empty">Aucun emprunt en cours.</p>
      ) : (
        <>
          <ul className="rows">
            {loans.map((loan) => {
              const book = bookOf(loan)
              return (
                <BookRow
                  key={loan.id}
                  book={book}
                  href={bookHref('accueil', book.id)}
                  detail={book.author}
                  actions={<ExtendLoan loan={loan} title={book.title} />}
                >
                  <DueDate loan={loan} />
                </BookRow>
              )
            })}
          </ul>
          <p className="muted">Les livres se rendent à l’accueil, où le retour est enregistré.</p>
        </>
      )}
    </section>
  )
}

function MyReservations({ reservations }: { reservations: Reservation[] }) {
  const { bookOf } = useLookup()
  return (
    <section>
      <h2>Mes réservations</h2>
      {reservations.length === 0 ? (
        <p className="empty">Aucune réservation. Pour mettre un livre de côté, réservez-le depuis sa fiche.</p>
      ) : (
        <ul className="rows">
          {reservations.map((item) => {
            const book = bookOf(item)
            return (
              <BookRow
                key={item.id}
                book={book}
                href={bookHref('accueil', book.id)}
                detail={book.author}
                actions={<CancelReservation reservation={item} title={book.title} />}
              >
                <ReservationStatus reservation={item} />
              </BookRow>
            )
          })}
        </ul>
      )}
    </section>
  )
}

function ReservationStatus({ reservation }: { reservation: Reservation }) {
  const { state } = useLibrary()
  if (reservation.status === 'ready') return <span className="tag tag-ok">À retirer à l’accueil</span>
  const position = waitingQueue(state, reservation.bookId).findIndex((other) => other.id === reservation.id) + 1
  return <span>En attente, {position === 1 ? 'vous êtes le prochain' : `position ${position}`}</span>
}

function MyHistory({ loans }: { loans: Loan[] }) {
  const { bookOf } = useLookup()
  if (loans.length === 0) return null
  return (
    <details>
      <summary>Livres déjà rendus ({loans.length})</summary>
      <ul className="plain-list">
        {loans.map((loan) => (
          <li key={loan.id}>
            {bookOf(loan).title}
            {loan.returnedAt && `, rendu le ${formatDay(loan.returnedAt)}`}
          </li>
        ))}
      </ul>
    </details>
  )
}
