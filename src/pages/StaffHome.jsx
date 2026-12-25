import { activeLoans, lateDays } from '../domain/circulation.js'
import { daysBetween, today } from '../domain/dates.js'
import { useLibrary } from '../store/store.js'
import { LoanList, ReservationList } from '../ui/Circulation.jsx'

const COMING_DAYS = 7

export function StaffHome({ user }) {
  const { state } = useLibrary()
  const day = today()
  const loans = activeLoans(state).sort((a, b) => a.dueAt.localeCompare(b.dueAt))
  const late = loans.filter((loan) => lateDays(loan, day) > 0)
  const coming = loans.filter((loan) => !lateDays(loan, day) && daysBetween(day, loan.dueAt) <= COMING_DAYS)
  const ready = state.reservations.filter((item) => item.status === 'ready')

  return (
    <>
      <div className="page-head">
        <h1>Bonjour {user.firstName}</h1>
        <a className="button" href="#/catalogue">Prêter un livre</a>
      </div>
      {late.length > 0 && (
        <section>
          <h2>Livres en retard ({late.length})</h2>
          <LoanList loans={late} page="accueil" />
        </section>
      )}
      {ready.length > 0 && (
        <section>
          <h2>Réservations à remettre ({ready.length})</h2>
          <ReservationList reservations={ready} page="accueil" />
        </section>
      )}
      {late.length + ready.length === 0 && (
        <div className="empty">
          <h2>Rien à traiter</h2>
          <p>Les livres en retard et les réservations à remettre apparaîtront ici. Pour prêter un livre, ouvrez sa fiche dans le catalogue.</p>
        </div>
      )}
      <section>
        <h2>Retours des {COMING_DAYS} prochains jours ({coming.length})</h2>
        <LoanList loans={coming} page="accueil" empty="Aucun retour attendu cette semaine. Tous les prêts sont dans la page Prêts." />
      </section>
    </>
  )
}
