import { Button } from '../../components/Button'
import { cancelReservation } from '../../domain/circulation'
import type { Reservation } from '../../domain/types'
import { useAct } from '../messages/feedback'

export function CancelReservation({ reservation, title }: { reservation: Reservation; title: string }) {
  const act = useAct()
  const cancel = () => act(cancelReservation, { reservationId: reservation.id }, `Réservation annulée : ${title}.`)
  return (
    <Button variant="quiet" aria-label={`Annuler la réservation de ${title}`} onClick={cancel}>
      Annuler
    </Button>
  )
}
