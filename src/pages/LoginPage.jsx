import { useState } from 'react'
import { LIBRARY_NAME, MIN_PASSWORD } from '../config.js'
import { RuleError, ruleMessage } from '../domain/errors.js'
import { openingStatus } from '../domain/hours.js'
import { checkPassword, hashPassword } from '../domain/password.js'
import { checkNewPassword, findByUsername, registerMember } from '../domain/users.js'
import { getState, run, signIn } from '../store/store.js'
import { Field, formValues } from '../ui/Field.jsx'

async function login({ username, password, remember }) {
  const user = findByUsername(getState(), username)
  if (!user || !(await checkPassword(password, user.passwordHash))) {
    throw new RuleError('Identifiant ou mot de passe incorrect.')
  }
  signIn(user.id, Boolean(remember))
}

async function register(values) {
  checkNewPassword(values.password, values.confirmation)
  const id = crypto.randomUUID()
  run(registerMember, { id, values, passwordHash: await hashPassword(values.password) })
  signIn(id, false)
}

export function LoginPage({ theme, onToggleTheme }) {
  const [registering, setRegistering] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const submit = async (event) => {
    event.preventDefault()
    const values = formValues(event.currentTarget)
    setBusy(true)
    setError(await ruleMessage(() => (registering ? register : login)(values)))
    setBusy(false)
  }

  return (
    <main className="login">
      <h1>{LIBRARY_NAME}</h1>
      <p className="muted">{openingStatus().label}</p>
      <form key={registering} className="panel form-grid" onSubmit={submit}>
        <h2 className="field-wide">{registering ? 'Créer un compte' : 'Connexion'}</h2>
        {registering && (
          <>
            <Field label="Prénom" name="firstName" autoComplete="given-name" required />
            <Field label="Nom" name="lastName" autoComplete="family-name" required />
            <Field wide label="E-mail" name="email" type="email" autoComplete="email" required />
          </>
        )}
        <Field wide label="Identifiant" name="username" autoComplete="username" autoCapitalize="none" required />
        <Field wide={!registering} label="Mot de passe" name="password" type="password" required
          autoComplete={registering ? 'new-password' : 'current-password'}
          hint={registering ? `${MIN_PASSWORD} caractères au minimum` : undefined} />
        {registering
          ? <Field label="Confirmer le mot de passe" name="confirmation" type="password" autoComplete="new-password" required />
          : <label className="check field-wide"><input type="checkbox" name="remember" /> Rester connecté sur cet appareil</label>}
        {error && <p className="form-error field-wide" role="alert">{error}</p>}
        <button className="button field-wide" disabled={busy}>{registering ? 'Créer mon compte' : 'Se connecter'}</button>
      </form>
      <p>
        {registering ? 'Déjà inscrit ?' : 'Pas encore inscrit ?'}{' '}
        <button type="button" className="link-button" onClick={() => { setRegistering(!registering); setError('') }}>
          {registering ? 'Se connecter' : 'Créer un compte'}
        </button>
      </p>
      <p><button type="button" className="link-button" onClick={onToggleTheme}>{theme === 'dark' ? 'Thème clair' : 'Thème sombre'}</button></p>
    </main>
  )
}
