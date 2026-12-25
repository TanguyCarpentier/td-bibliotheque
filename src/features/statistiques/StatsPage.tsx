import { today } from '../../domain/dates'
import { libraryStats } from '../../domain/stats'
import { useLibrary } from '../../store/store'

type Row = [label: string, value: number]

function BarTable({ caption, rows }: { caption: string; rows: Row[] }) {
  const max = Math.max(1, ...rows.map(([, value]) => value))
  return (
    <table className="bars">
      <caption>{caption}</caption>
      <tbody>
        {rows.map(([label, value]) => (
          <tr key={label}>
            <th scope="row">{label}</th>
            <td className="bar-cell">
              <div className="bar" style={{ width: `${(value / max) * 100}%` }} />
            </td>
            <td className="bar-value">{value}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

const Figures = ({ title, rows }: { title: string; rows: Row[] }) => (
  <section>
    <h2>{title}</h2>
    <dl className="figures">
      {rows.map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value.toLocaleString('fr-FR')}</dd>
        </div>
      ))}
    </dl>
  </section>
)

export function StatsPage() {
  const { state } = useLibrary()
  const stats = libraryStats(state, today())
  const activity: Row[] = [
    ['Prêts en cours', stats.activeLoans],
    ['dont en retard', stats.lateLoans],
    ['Réservations ouvertes', stats.openReservations],
    ['Prêts depuis le début', stats.totalLoans],
    ['Adhérents', stats.members],
  ]
  const collection: Row[] = [
    ['Titres', stats.titles],
    ['Exemplaires', stats.copies],
    ['Exemplaires disponibles', stats.available],
  ]
  return (
    <>
      <h1>Statistiques</h1>
      <div className="columns">
        <Figures title="Activité" rows={activity} />
        <Figures title="Fonds" rows={collection} />
        <BarTable caption="Livres les plus empruntés" rows={stats.mostBorrowed} />
        <BarTable caption="Titres par genre" rows={stats.byGenre} />
      </div>
    </>
  )
}
