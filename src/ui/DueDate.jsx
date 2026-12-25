import { daysBetween, formatDay, today } from '../domain/dates.js'
import { lateDays } from '../domain/circulation.js'

export const plural = (count, one, many = `${one}s`) => `${count.toLocaleString('fr-FR')} ${count > 1 ? many : one}`

export function DueDate({ loan }) {
  const day = today()
  const late = lateDays(loan, day)
  if (late) return <span className="tag tag-late">En retard de {plural(late, 'jour')}</span>
  const left = daysBetween(day, loan.dueAt)
  return <span className={left <= 3 ? 'tag tag-soon' : undefined}>{left === 0 ? 'À rendre aujourd’hui' : `À rendre le ${formatDay(loan.dueAt)}`}</span>
}
