import { BookRow } from '../../components/BookRow'
import { Button } from '../../components/Button'
import { DueDate } from '../../components/DueDate'
import { returnLoan } from '../../domain/circulation'
import { formatDay, today } from '../../domain/dates'
import type { Loan } from '../../domain/types'
import { bookHref, type PageId } from '../../router'
import { useLookup } from '../../store/useLookup'
import { useAct } from '../messages/feedback'
import { Contact } from './Contact'
import { ExtendLoan } from './ExtendLoan'

interface LoanListProps {
  loans: Loan[]
  /** Page sur laquelle s'ouvre la fiche du livre. */
  page: PageId
  /** Texte affiché quand la liste est vide. */
  empty?: string
}

export function LoanList({ loans, page, empty }: LoanListProps) {
  const act = useAct()
  const { bookOf, memberOf } = useLookup()
  if (loans.length === 0) return <p className="empty">{empty}</p>
  return (
    <ul className="rows">
      {loans.map((loan) => {
        const book = bookOf(loan)
        const giveBack = () => act(returnLoan, { loanId: loan.id, day: today() }, `Retour enregistré : ${book.title}.`)
        return (
          <BookRow
            key={loan.id}
            book={book}
            href={bookHref(page, book.id)}
            detail={<Contact member={memberOf(loan)} />}
            actions={
              !loan.returnedAt && (
                <>
                  <ExtendLoan loan={loan} title={book.title} />
                  <Button variant="quiet" aria-label={`Enregistrer le retour de ${book.title}`} onClick={giveBack}>
                    Enregistrer le retour
                  </Button>
                </>
              )
            }
          >
            {loan.returnedAt ? <span>Rendu le {formatDay(loan.returnedAt)}</span> : <DueDate loan={loan} />}
          </BookRow>
        )
      })}
    </ul>
  )
}
