import { useState } from 'react'
import { Button } from '../../components/Button'
import { Field } from '../../components/Field'
import { ROLES } from '../../config'
import { memberLoans } from '../../domain/circulation'
import { matches } from '../../domain/search'
import { plural } from '../../domain/text'
import type { Role, User } from '../../domain/types'
import { fullName } from '../../domain/users'
import { useLibrary } from '../../store/store'
import { RegisterButton } from './RegisterButton'
import { ResetDialog } from './ResetDialog'
import { RoleDialog } from './RoleDialog'

export function UsersPage() {
  const { state } = useLibrary()
  const [query, setQuery] = useState('')
  const [resetting, setResetting] = useState<User | null>(null)
  const [roleChange, setRoleChange] = useState<{ user: User; role: Role } | null>(null)
  const users = state.users
    .filter((user) => matches(query, fullName(user), user.username, user.email))
    .sort((a, b) => a.lastName.localeCompare(b.lastName, 'fr'))

  return (
    <>
      <div className="page-head">
        <h1>Comptes</h1>
        <RegisterButton />
      </div>
      <Field
        label="Chercher un compte"
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <p className="muted" role="status">
        {plural(users.length, 'compte')}
      </p>
      <ul className="rows">
        {users.map((user) => {
          const loans = memberLoans(state, user.id).length
          return (
            <li key={user.id}>
              <div className="row-main">
                <span className="row-title">{fullName(user)}</span>
                <span className="muted">{[user.username, user.email || user.phone].join(', ')}</span>
                {loans > 0 && <span>{plural(loans, 'emprunt')} en cours</span>}
              </div>
              <div className="actions">
                <select
                  aria-label={`Rôle de ${fullName(user)}`}
                  value={user.role}
                  onChange={(event) => setRoleChange({ user, role: event.target.value as Role })}
                >
                  {Object.entries(ROLES).map(([role, label]) => (
                    <option key={role} value={role}>
                      {label}
                    </option>
                  ))}
                </select>
                <Button
                  variant="quiet"
                  aria-label={`Réinitialiser le mot de passe de ${fullName(user)}`}
                  onClick={() => setResetting(user)}
                >
                  Réinitialiser le mot de passe
                </Button>
              </div>
            </li>
          )
        })}
      </ul>
      {roleChange && <RoleDialog {...roleChange} onClose={() => setRoleChange(null)} />}
      {resetting && <ResetDialog user={resetting} onClose={() => setResetting(null)} />}
    </>
  )
}
