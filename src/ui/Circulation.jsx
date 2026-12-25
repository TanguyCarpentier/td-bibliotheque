// Lignes de prêt et de réservation, communes à l'accueil du personnel et à la page Prêts.
import { borrowBook, cancelReservation, returnLoan } from '../domain/circulation.js'
import { formatDay, today } from '../domain/dates.js'
import { fullName } from '../domain/users.js'
import { bookHref } from '../router.js'
import { useLibrary } from '../store/store.js'
import { Cover } from './Cover.jsx'
import { DueDate } from './DueDate.jsx'
import { useAct } from './feedback.jsx'

function Contact({ member }) {
  if (!member) return null
  return (
    <span className="muted">
      {fullName(member)}
      {member.phone && <>, <a href={`tel:${member.phone.replace(/\s/g, '')}`}>{member.phone}</a></>}
      {', '}<a href={`mailto:${member.email}`}>{member.email}</a>
    </span>
  )
}

function Row({ page, book, member, children, actions }) {
  return (
    <li>
      <Cover book={book} />
      <div className="row-main">
        <a className="row-title" href={bookHref(page, book.id)}>{book.title}</a>
        <Contact member={member} />
        {children}
      </div>
      <div className="actions">{actions}</div>
    </li>
  )
}

const useFind = () => {
  const { state } = useLibrary()
  return {
    bookOf: (item) => state.books.find((book) => book.id === item.bookId),
    memberOf: (item) => state.users.find((user) => user.id === item.memberId),
  }
}

export function LoanList({ loans, page, empty }) {
  const act = useAct()
  const { bookOf, memberOf } = useFind()
  if (!loans.length) return <p className="empty">{empty}</p>
  return (
    <ul className="rows">
      {loans.map((loan) => {
        const book = bookOf(loan)
        return (
          <Row key={loan.id} page={page} book={book} member={memberOf(loan)}
            actions={!loan.returnedAt && (
              <button type="button" className="button button-quiet" aria-label={`Enregistrer le retour de ${book.title}`}
                onClick={() => act(returnLoan, { loanId: loan.id, day: today() }, `Retour enregistré : ${book.title}.`)}>
                Enregistrer le retour
              </button>
            )}>
            {loan.returnedAt ? <span>Rendu le {formatDay(loan.returnedAt)}</span> : <DueDate loan={loan} />}
          </Row>
        )
      })}
    </ul>
  )
}

export function ReservationList({ reservations, page, empty }) {
  const act = useAct()
  const { bookOf, memberOf } = useFind()
  if (!reservations.length) return <p className="empty">{empty}</p>
  return (
    <ul className="rows">
      {reservations.map((item) => {
        const book = bookOf(item)
        const ready = item.status === 'ready'
        return (
          <Row key={item.id} page={page} book={book} member={memberOf(item)}
            actions={
              <>
                {ready && (
                  <button type="button" className="button" aria-label={`Remettre ${book.title}`}
                    onClick={() => act(borrowBook, { bookId: item.bookId, memberId: item.memberId, day: today() }, `Prêt enregistré : ${book.title}.`)}>
                    Remettre le livre
                  </button>
                )}
                <button type="button" className="button button-quiet" aria-label={`Annuler la réservation de ${book.title}`}
                  onClick={() => act(cancelReservation, { reservationId: item.id }, `Réservation annulée : ${book.title}.`)}>
                  Annuler
                </button>
              </>
            }>
            {ready ? <span className="tag tag-ok">À remettre</span> : <span>En attente depuis le {formatDay(item.createdAt)}</span>}
          </Row>
        )
      })}
    </ul>
  )
}
