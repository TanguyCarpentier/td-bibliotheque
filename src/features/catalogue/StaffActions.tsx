import { type FormEvent, useState } from 'react'
import { Button } from '../../components/Button'
import { DueDate } from '../../components/DueDate'
import { Field } from '../../components/Field'
import { removeBook } from '../../domain/books'
import { activeLoans, borrowBook } from '../../domain/circulation'
import { today } from '../../domain/dates'
import type { Book } from '../../domain/types'
import { fullName } from '../../domain/users'
import { useLibrary } from '../../store/store'
import { useLookup } from '../../store/useLookup'
import { useAct } from '../messages/feedback'

interface StaffActionsProps {
  book: Book
  onEdit: () => void
  onRemoved: () => void
}

export function StaffActions({ book, onEdit, onRemoved }: StaffActionsProps) {
  const { state } = useLibrary()
  const { memberOf } = useLookup()
  const act = useAct()
  const [confirming, setConfirming] = useState(false)
  const loans = activeLoans(state).filter((loan) => loan.bookId === book.id)

  const remove = () => {
    if (act(removeBook, { id: book.id }, `${book.title} a été retiré du catalogue.`)) onRemoved()
    else setConfirming(false)
  }

  return (
    <>
      {loans.length > 0 && (
        <ul className="plain-list">
          {loans.map((loan) => (
            <li key={loan.id}>
              {fullName(memberOf(loan))} : <DueDate loan={loan} />
            </li>
          ))}
        </ul>
      )}
      <LendForm book={book} />
      {confirming ? (
        <div className="confirm" role="alert">
          <p>Retirer ce livre du catalogue ?</p>
          <div className="actions">
            <Button variant="danger" onClick={remove}>
              Retirer
            </Button>
            <Button variant="quiet" onClick={() => setConfirming(false)}>
              Garder
            </Button>
          </div>
        </div>
      ) : (
        <div className="actions">
          <Button variant="quiet" onClick={onEdit}>
            Modifier
          </Button>
          <Button variant="quiet" onClick={() => setConfirming(true)}>
            Retirer du catalogue
          </Button>
        </div>
      )}
    </>
  )
}

function LendForm({ book }: { book: Book }) {
  const { state } = useLibrary()
  const { memberOf } = useLookup()
  const act = useAct()
  const [memberId, setMemberId] = useState('')
  const members = state.users
    .filter((item) => item.role === 'member')
    .sort((a, b) => a.lastName.localeCompare(b.lastName, 'fr'))

  const lend = (event: FormEvent) => {
    event.preventDefault()
    const message = `Prêt enregistré pour ${fullName(memberOf({ memberId }))}.`
    if (act(borrowBook, { bookId: book.id, memberId, day: today() }, message)) setMemberId('')
  }

  return (
    <form className="inline-form" onSubmit={lend}>
      <Field label="Prêter à">
        <select value={memberId} onChange={(event) => setMemberId(event.target.value)} required>
          <option value="">Choisir un adhérent…</option>
          {members.map((item) => (
            <option key={item.id} value={item.id}>
              {item.lastName} {item.firstName}
            </option>
          ))}
        </select>
      </Field>
      <Button type="submit">Prêter</Button>
    </form>
  )
}
