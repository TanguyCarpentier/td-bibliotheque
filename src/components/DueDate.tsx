import { lateDays } from '../domain/circulation'
import { daysBetween, formatDay, today } from '../domain/dates'
import { plural } from '../domain/text'
import type { Loan } from '../domain/types'

export function DueDate({ loan }: { loan: Loan }) {
  const day = today()
  const late = lateDays(loan, day)
  if (late) return <span className="tag tag-late">En retard de {plural(late, 'jour')}</span>
  const left = daysBetween(day, loan.dueAt)
  return (
    <span className={left <= 3 ? 'tag tag-soon' : undefined}>
      {left === 0 ? 'À rendre aujourd’hui' : `À rendre le ${formatDay(loan.dueAt)}`}
      {loan.extended && ', prolongé'}
    </span>
  )
}
