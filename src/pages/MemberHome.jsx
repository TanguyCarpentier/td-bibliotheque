import { MAX_LOANS } from '../config.js'
import { cancelReservation, memberLoans, memberReservations, waitingQueue } from '../domain/circulation.js'
import { formatDay } from '../domain/dates.js'
import { bookHref } from '../router.js'
import { useLibrary } from '../store/store.js'
import { Cover } from '../ui/Cover.jsx'
import { DueDate, plural } from '../ui/DueDate.jsx'
import { useAct } from '../ui/feedback.jsx'

export function MemberHome({ user }) {
  const { state } = useLibrary()
  const act = useAct()
  const bookOf = (id) => state.books.find((book) => book.id === id)
  const loans = memberLoans(state, user.id).sort((a, b) => a.dueAt.localeCompare(b.dueAt))
  const reservations = memberReservations(state, user.id)
  const history = state.loans.filter((loan) => loan.memberId === user.id && loan.returnedAt)
  const left = MAX_LOANS - loans.length

  const row = (book, details, action) => (
    <>
      <Cover book={book} />
      <div className="row-main">
        <a className="row-title" href={bookHref('accueil', book.id)}>{book.title}</a>
        <span className="muted">{book.author}</span>
        {details}
      </div>
      {action}
    </>
  )

  return (
    <>
      <div className="page-head">
        <div>
          <h1>Bonjour {user.firstName}</h1>
          <p className="muted">
            {left > 0 ? `Vous pouvez encore emprunter ${plural(left, 'livre')}.` : `Vous avez atteint la limite de ${MAX_LOANS} emprunts.`}
          </p>
        </div>
        <a className="button" href="#/catalogue">Chercher un livre</a>
      </div>

      <section>
        <h2>Mes emprunts</h2>
        {loans.length
          ? <ul className="rows">{loans.map((loan) => <li key={loan.id}>{row(bookOf(loan.bookId), <DueDate loan={loan} />)}</li>)}</ul>
          : <p className="empty">Aucun emprunt en cours.</p>}
        {loans.length > 0 && <p className="muted">Les livres se rendent à l’accueil, où le retour est enregistré.</p>}
      </section>

      <section>
        <h2>Mes réservations</h2>
        {reservations.length
          ? (
            <ul className="rows">
              {reservations.map((item) => {
                const book = bookOf(item.bookId)
                const position = waitingQueue(state, item.bookId).findIndex((other) => other.id === item.id) + 1
                return (
                  <li key={item.id}>
                    {row(book,
                      item.status === 'ready'
                        ? <span className="tag tag-ok">Mis de côté pour vous</span>
                        : <span>En attente, {position === 1 ? 'vous êtes le prochain' : `position ${position}`}</span>,
                      <button type="button" className="button button-quiet" aria-label={`Annuler la réservation de ${book.title}`}
                        onClick={() => act(cancelReservation, { reservationId: item.id }, `Réservation annulée : ${book.title}.`)}>
                        Annuler
                      </button>)}
                  </li>
                )
              })}
            </ul>
          )
          : <p className="empty">Aucune réservation. Quand un livre est emprunté, réservez-le depuis sa fiche.</p>}
      </section>

      {history.length > 0 && (
        <details>
          <summary>Livres déjà rendus ({history.length})</summary>
          <ul className="plain-list">
            {history.map((loan) => <li key={loan.id}>{bookOf(loan.bookId).title}, rendu le {formatDay(loan.returnedAt)}</li>)}
          </ul>
        </details>
      )}
    </>
  )
}
