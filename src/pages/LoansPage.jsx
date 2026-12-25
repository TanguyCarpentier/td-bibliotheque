import { useState } from 'react'
import { isOpen } from '../domain/circulation.js'
import { matches } from '../domain/search.js'
import { fullName } from '../domain/users.js'
import { useLibrary } from '../store/store.js'
import { LoanList, ReservationList } from '../ui/Circulation.jsx'
import { Field } from '../ui/Field.jsx'

const HISTORY_SIZE = 50

export function LoansPage() {
  const { state } = useLibrary()
  const [query, setQuery] = useState('')
  const found = (item) => matches(query,
    state.books.find((book) => book.id === item.bookId)?.title,
    fullName(state.users.find((user) => user.id === item.memberId)))

  const loans = state.loans.filter(found)
  const active = loans.filter((loan) => !loan.returnedAt).sort((a, b) => a.dueAt.localeCompare(b.dueAt))
  const returned = loans.filter((loan) => loan.returnedAt).sort((a, b) => b.returnedAt.localeCompare(a.returnedAt))
  const reservations = state.reservations.filter((item) => isOpen(item) && found(item))
  const nothing = query ? 'Aucun résultat pour cette recherche.' : undefined

  return (
    <>
      <div className="page-head">
        <h1>Prêts</h1>
        <a className="button" href="#/catalogue">Prêter un livre</a>
      </div>
      <Field label="Chercher un adhérent ou un titre" type="search" value={query} onChange={(event) => setQuery(event.target.value)} />
      <section>
        <h2>En cours ({active.length})</h2>
        <LoanList loans={active} page="prets" empty={nothing ?? 'Aucun prêt en cours.'} />
      </section>
      <section>
        <h2>Réservations ({reservations.length})</h2>
        <ReservationList reservations={reservations} page="prets" empty={nothing ?? 'Aucune réservation.'} />
      </section>
      <details>
        <summary>Derniers retours ({returned.length})</summary>
        <LoanList loans={returned.slice(0, HISTORY_SIZE)} page="prets" empty={nothing ?? 'Aucun retour enregistré.'} />
      </details>
    </>
  )
}
