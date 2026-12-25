import { useState } from 'react'
import { MAX_LOANS } from '../config.js'
import { removeBook } from '../domain/books.js'
import { availableCopies, borrowBook, memberLoans, memberReservations, reserveBook, waitingQueue } from '../domain/circulation.js'
import { today } from '../domain/dates.js'
import { fullName } from '../domain/users.js'
import { useLibrary } from '../store/store.js'
import { Cover } from '../ui/Cover.jsx'
import { Dialog } from '../ui/Dialog.jsx'
import { DueDate, plural } from '../ui/DueDate.jsx'
import { useAct } from '../ui/feedback.jsx'
import { Field } from '../ui/Field.jsx'
import { BookForm } from './BookForm.jsx'

export function BookDialog({ book, user, onClose }) {
  const { state } = useLibrary()
  const [editing, setEditing] = useState(false)
  const free = availableCopies(state, book)
  const waiting = waitingQueue(state, book.id).length

  if (editing) {
    return (
      <Dialog label={`Modifier ${book.title}`} onClose={() => setEditing(false)}>
        <BookForm book={book} onDone={() => setEditing(false)} onCancel={() => setEditing(false)} />
      </Dialog>
    )
  }

  return (
    <Dialog label={book.title} onClose={onClose}>
      <div className="book-details">
        <Cover book={book} size="L" />
        <div>
          <h2>{book.title}</h2>
          <p>{book.author}</p>
          <p className="muted">
            {[book.genre, book.year && (book.year < 0 ? `${-book.year} av. J.-C.` : book.year), book.isbn && `ISBN ${book.isbn}`].filter(Boolean).join(' · ')}
          </p>
          {book.summary && <p>{book.summary}</p>}
          <p>
            <strong>{free ? `${plural(free, 'exemplaire disponible', 'exemplaires disponibles')} sur ${book.copies}` : 'Aucun exemplaire disponible'}</strong>
            {waiting > 0 && `, ${plural(waiting, 'personne')} en attente`}
          </p>
          {user.role === 'member'
            ? <MemberActions state={state} book={book} user={user} free={free} />
            : <StaffActions state={state} book={book} onEdit={() => setEditing(true)} onClose={onClose} />}
        </div>
      </div>
    </Dialog>
  )
}

function MemberActions({ state, book, user, free }) {
  const act = useAct()
  const loans = memberLoans(state, user.id)
  const loan = loans.find((item) => item.bookId === book.id)
  const reservation = memberReservations(state, user.id).find((item) => item.bookId === book.id)
  const params = { bookId: book.id, memberId: user.id, day: today() }

  if (loan) return <p>Vous avez ce livre. <DueDate loan={loan} /></p>
  if (reservation?.status === 'waiting') return <p>Vous avez réservé ce livre. Il sera mis de côté pour vous dès son retour.</p>
  if (free === 0 && !reservation) {
    return (
      <button type="button" className="button" onClick={() => act(reserveBook, params, 'Réservation enregistrée. Suivez-la depuis l’accueil.')}>
        Réserver
      </button>
    )
  }
  if (loans.length >= MAX_LOANS) return <p>Vous avez déjà {MAX_LOANS} livres : rendez-en un pour emprunter celui-ci.</p>
  return (
    <>
      {reservation && <p><span className="tag tag-ok">Mis de côté pour vous</span></p>}
      <button type="button" className="button" onClick={() => act(borrowBook, params, `Emprunt enregistré : ${book.title}.`)}>Emprunter</button>
    </>
  )
}

function StaffActions({ state, book, onEdit, onClose }) {
  const act = useAct()
  const [memberId, setMemberId] = useState('')
  const [confirming, setConfirming] = useState(false)
  const members = state.users.filter((item) => item.role === 'member').sort((a, b) => a.lastName.localeCompare(b.lastName, 'fr'))
  const loans = state.loans.filter((loan) => loan.bookId === book.id && !loan.returnedAt)

  const lend = (event) => {
    event.preventDefault()
    const name = fullName(members.find((item) => item.id === memberId))
    if (act(borrowBook, { bookId: book.id, memberId, day: today() }, `Prêt enregistré pour ${name}.`)) setMemberId('')
  }

  return (
    <>
      {loans.length > 0 && (
        <ul className="plain-list">
          {loans.map((loan) => <li key={loan.id}>{fullName(state.users.find((item) => item.id === loan.memberId))} : <DueDate loan={loan} /></li>)}
        </ul>
      )}
      <form className="inline-form" onSubmit={lend}>
        <Field label="Prêter à">
          <select value={memberId} onChange={(event) => setMemberId(event.target.value)} required>
            <option value="">Choisir un adhérent…</option>
            {members.map((item) => <option key={item.id} value={item.id}>{item.lastName} {item.firstName}</option>)}
          </select>
        </Field>
        <button className="button">Prêter</button>
      </form>
      {confirming
        ? (
          <div className="confirm" role="alert">
            <p>Retirer ce livre du catalogue ?</p>
            <div className="actions">
              <button type="button" className="button button-danger"
                onClick={() => (act(removeBook, { id: book.id }, `${book.title} a été retiré du catalogue.`) ? onClose() : setConfirming(false))}>
                Retirer
              </button>
              <button type="button" className="button button-quiet" onClick={() => setConfirming(false)}>Garder</button>
            </div>
          </div>
        )
        : (
          <div className="actions">
            <button type="button" className="button button-quiet" onClick={onEdit}>Modifier</button>
            <button type="button" className="button button-quiet" onClick={() => setConfirming(true)}>Retirer du catalogue</button>
          </div>
        )}
    </>
  )
}
