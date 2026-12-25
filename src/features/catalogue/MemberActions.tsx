import { Button } from '../../components/Button'
import { DueDate } from '../../components/DueDate'
import { MAX_RESERVATIONS } from '../../config'
import { memberLoans, memberReservations, reserveBook } from '../../domain/circulation'
import { today } from '../../domain/dates'
import type { Book, User } from '../../domain/types'
import { useLibrary } from '../../store/store'
import { useAct } from '../messages/feedback'
import { ExtendLoan } from '../prets/ExtendLoan'

interface MemberActionsProps {
  book: Book
  user: User
  /** Nombre d'exemplaires disponibles. */
  free: number
}

// Ce que l'adhérent peut faire de ce livre à distance : le réserver, le prolonger, ou savoir pourquoi il ne peut pas.
export function MemberActions({ book, user, free }: MemberActionsProps) {
  const { state } = useLibrary()
  const act = useAct()
  const loan = memberLoans(state, user.id).find((item) => item.bookId === book.id)
  const reservations = memberReservations(state, user.id)
  const reservation = reservations.find((item) => item.bookId === book.id)

  if (loan) {
    return (
      <>
        <p>
          Vous avez ce livre. <DueDate loan={loan} />
        </p>
        <ExtendLoan loan={loan} title={book.title} />
      </>
    )
  }
  if (reservation?.status === 'waiting') {
    return <p>Vous avez réservé ce livre. Il sera mis de côté pour vous dès son retour.</p>
  }
  if (reservation) {
    return (
      <p>
        <span className="tag tag-ok">Mis de côté pour vous</span> Venez le retirer à l’accueil.
      </p>
    )
  }
  if (reservations.length >= MAX_RESERVATIONS) {
    return <p>Vous avez déjà {MAX_RESERVATIONS} réservations : annulez-en une pour réserver ce livre.</p>
  }

  const reserve = () =>
    act(
      reserveBook,
      { bookId: book.id, memberId: user.id, day: today() },
      free > 0
        ? 'Livre mis de côté : venez le retirer à l’accueil.'
        : 'Réservation enregistrée. Suivez-la depuis la page Accueil.',
    )
  return <Button onClick={reserve}>Réserver</Button>
}
