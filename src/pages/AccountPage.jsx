import { useState } from 'react'
import { MIN_PASSWORD, ROLES } from '../config.js'
import { RuleError, ruleMessage } from '../domain/errors.js'
import { checkPassword, hashPassword } from '../domain/password.js'
import { checkNewPassword, setPassword, updateProfile } from '../domain/users.js'
import { run } from '../store/store.js'
import { Field, formValues } from '../ui/Field.jsx'
import { useNotify } from '../ui/feedback.jsx'

export function AccountPage({ user }) {
  return (
    <>
      <h1>Mon compte</h1>
      <p className="muted">{ROLES[user.role]}</p>
      <ProfileForm user={user} />
      <PasswordForm user={user} />
    </>
  )
}

function ProfileForm({ user }) {
  const notify = useNotify()
  const [error, setError] = useState('')
  const submit = async (event) => {
    event.preventDefault()
    const values = formValues(event.currentTarget)
    const refusal = await ruleMessage(() => run(updateProfile, { id: user.id, values }))
    setError(refusal)
    if (!refusal) notify('Informations enregistrées.')
  }
  return (
    <form className="panel form-grid" onSubmit={submit}>
      <h2 className="field-wide">Mes informations</h2>
      <Field label="Prénom" name="firstName" defaultValue={user.firstName} autoComplete="given-name" required />
      <Field label="Nom" name="lastName" defaultValue={user.lastName} autoComplete="family-name" required />
      <Field label="E-mail" name="email" type="email" defaultValue={user.email} autoComplete="email" required />
      <Field label="Téléphone" name="phone" type="tel" defaultValue={user.phone} autoComplete="tel" />
      <Field wide label="Adresse" name="address" defaultValue={user.address} autoComplete="street-address" />
      <Field label="Date de naissance" name="birthDate" type="date" defaultValue={user.birthDate} autoComplete="bday" />
      <Field label="Identifiant" name="username" defaultValue={user.username} autoComplete="username" required />
      {error && <p className="form-error field-wide" role="alert">{error}</p>}
      <div className="field-wide"><button className="button">Enregistrer</button></div>
    </form>
  )
}

function PasswordForm({ user }) {
  const notify = useNotify()
  const [error, setError] = useState('')
  const submit = async (event) => {
    event.preventDefault()
    const form = event.currentTarget
    const { current, password, confirmation } = formValues(form)
    const refusal = await ruleMessage(async () => {
      if (!(await checkPassword(current, user.passwordHash))) throw new RuleError('Le mot de passe actuel est incorrect.')
      checkNewPassword(password, confirmation)
      run(setPassword, { id: user.id, passwordHash: await hashPassword(password) })
    })
    setError(refusal)
    if (refusal) return
    form.reset()
    notify('Mot de passe modifié.')
  }
  return (
    <form className="panel form-grid" onSubmit={submit}>
      <h2 className="field-wide">Mot de passe</h2>
      <Field wide label="Mot de passe actuel" name="current" type="password" autoComplete="current-password" required />
      <Field label="Nouveau mot de passe" name="password" type="password" autoComplete="new-password" hint={`${MIN_PASSWORD} caractères au minimum`} required />
      <Field label="Confirmer" name="confirmation" type="password" autoComplete="new-password" required />
      {error && <p className="form-error field-wide" role="alert">{error}</p>}
      <div className="field-wide"><button className="button">Changer le mot de passe</button></div>
    </form>
  )
}
