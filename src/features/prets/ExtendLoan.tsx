import { Button } from '../../components/Button'
import { LOAN_DAYS } from '../../config'
import { extendLoan, extensionRefusal } from '../../domain/circulation'
import { today } from '../../domain/dates'
import type { Loan } from '../../domain/types'
import { useLibrary } from '../../store/store'
import { useAct } from '../messages/feedback'

// Absent quand la prolongation est impossible : les conditions sont dans Infos pratiques.
export function ExtendLoan({ loan, title }: { loan: Loan; title: string }) {
  const { state } = useLibrary()
  const act = useAct()
  if (extensionRefusal(state, loan, today())) return null
  const extend = () =>
    act(extendLoan, { loanId: loan.id, day: today() }, `Prêt prolongé de ${LOAN_DAYS} jours : ${title}.`)
  return (
    <Button variant="quiet" aria-label={`Prolonger ${title}`} onClick={extend}>
      Prolonger
    </Button>
  )
}
