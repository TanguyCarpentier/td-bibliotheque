import { useState } from 'react'
import { ButtonLink } from '../../components/Button'
import { Field } from '../../components/Field'
import { isOpen } from '../../domain/circulation'
import { matches } from '../../domain/search'
import { fullName } from '../../domain/users'
import { useLibrary } from '../../store/store'
import { useLookup } from '../../store/useLookup'
import { LoanList } from './LoanList'
import { ReservationList } from './ReservationList'

const HISTORY_SIZE = 50

export function LoansPage() {
  const { state } = useLibrary()
  const { bookOf, memberOf } = useLookup()
  const [query, setQuery] = useState('')
  const found = (item: { bookId: string; memberId: string }) =>
    matches(query, bookOf(item).title, fullName(memberOf(item)))

  const loans = state.loans.filter(found)
  const active = loans.filter((loan) => !loan.returnedAt).sort((a, b) => a.dueAt.localeCompare(b.dueAt))
  const returned = loans
    .filter((loan) => loan.returnedAt)
    .sort((a, b) => (b.returnedAt ?? '').localeCompare(a.returnedAt ?? ''))
  const reservations = state.reservations.filter((item) => isOpen(item) && found(item))
  const nothing = query ? 'Aucun résultat pour cette recherche.' : undefined

  return (
    <>
      <div className="page-head">
        <h1>Prêts</h1>
        <ButtonLink href="#/catalogue">Prêter un livre</ButtonLink>
      </div>
      <Field
        label="Chercher un adhérent ou un titre"
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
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
