import { useState } from 'react'
import { ROLES } from '../config.js'
import { memberLoans } from '../domain/circulation.js'
import { hashPassword, temporaryPassword } from '../domain/password.js'
import { matches } from '../domain/search.js'
import { changeRole, fullName, setPassword } from '../domain/users.js'
import { useLibrary } from '../store/store.js'
import { Dialog } from '../ui/Dialog.jsx'
import { plural } from '../ui/DueDate.jsx'
import { useAct } from '../ui/feedback.jsx'
import { Field } from '../ui/Field.jsx'

export function UsersPage() {
  const { state } = useLibrary()
  const [query, setQuery] = useState('')
  const [resetting, setResetting] = useState(null)
  const [roleChange, setRoleChange] = useState(null)
  const users = state.users
    .filter((user) => matches(query, fullName(user), user.username, user.email))
    .sort((a, b) => a.lastName.localeCompare(b.lastName, 'fr'))

  return (
    <>
      <h1>Comptes</h1>
      <Field label="Chercher un compte" type="search" value={query} onChange={(event) => setQuery(event.target.value)} />
      <p className="muted" role="status">{plural(users.length, 'compte')}</p>
      <ul className="rows">
        {users.map((user) => {
          const loans = memberLoans(state, user.id).length
          return (
            <li key={user.id}>
              <div className="row-main">
                <span className="row-title">{fullName(user)}</span>
                <span className="muted">{user.username}, {user.email}</span>
                {loans > 0 && <span>{plural(loans, 'emprunt')} en cours</span>}
              </div>
              <div className="actions">
                <select aria-label={`Rôle de ${fullName(user)}`} value={user.role}
                  onChange={(event) => setRoleChange({ user, role: event.target.value })}>
                  {Object.entries(ROLES).map(([role, label]) => <option key={role} value={role}>{label}</option>)}
                </select>
                <button type="button" className="button button-quiet" aria-label={`Réinitialiser le mot de passe de ${fullName(user)}`} onClick={() => setResetting(user)}>
                  Réinitialiser le mot de passe
                </button>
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

const ROLE_EFFECTS = {
  member: 'Cette personne ne pourra plus enregistrer de prêts ni modifier le catalogue.',
  librarian: 'Cette personne pourra enregistrer les prêts et modifier le catalogue.',
  admin: 'Cette personne pourra aussi gérer tous les comptes.',
}

function RoleDialog({ user, role, onClose }) {
  const act = useAct()
  const confirm = () => {
    act(changeRole, { id: user.id, role }, `${fullName(user)} : ${ROLES[role].toLowerCase()}.`)
    onClose()
  }
  return (
    <Dialog label="Changer le rôle" onClose={onClose}>
      <h2>{fullName(user)} : {ROLES[user.role].toLowerCase()} devient {ROLES[role].toLowerCase()}</h2>
      <p>{ROLE_EFFECTS[role]}</p>
      <div className="actions">
        <button type="button" className="button" onClick={confirm}>Changer le rôle</button>
        <button type="button" className="button button-quiet" onClick={onClose}>Annuler</button>
      </div>
    </Dialog>
  )
}

function ResetDialog({ user, onClose }) {
  const act = useAct()
  const [password, setPasswordShown] = useState('')

  const reset = async () => {
    const next = temporaryPassword()
    if (act(setPassword, { id: user.id, passwordHash: await hashPassword(next) }, 'Mot de passe réinitialisé.')) setPasswordShown(next)
  }

  return (
    <Dialog label="Réinitialiser le mot de passe" onClose={onClose}>
      <h2>Mot de passe de {fullName(user)}</h2>
      {password
        ? (
          <>
            <p>Nouveau mot de passe, affiché une seule fois :</p>
            <p><code className="secret">{password}</code></p>
            <button type="button" className="button" onClick={onClose}>J’ai noté le mot de passe</button>
          </>
        )
        : (
          <>
            <p>L’ancien mot de passe ne fonctionnera plus.</p>
            <div className="actions">
              <button type="button" className="button" onClick={reset}>Réinitialiser</button>
              <button type="button" className="button button-quiet" onClick={onClose}>Annuler</button>
            </div>
          </>
        )}
    </Dialog>
  )
}
