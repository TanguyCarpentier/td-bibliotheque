import { Button } from '../../components/Button'
import { Field, FormError } from '../../components/Field'
import { useRuleForm } from '../../components/useRuleForm'
import { MIN_PASSWORD, ROLES } from '../../config'
import { today } from '../../domain/dates'
import { RuleError } from '../../domain/errors'
import { checkPassword, hashPassword } from '../../domain/password'
import type { Profile, User } from '../../domain/types'
import { checkNewPassword, setPassword, updateProfile } from '../../domain/users'
import { run } from '../../store/store'
import { useNotify } from '../messages/feedback'

export function AccountPage({ user }: { user: User }) {
  return (
    <>
      <h1>Mon compte</h1>
      <p className="muted">{ROLES[user.role]}</p>
      <ProfileForm user={user} />
      <PasswordForm user={user} />
    </>
  )
}

function ProfileForm({ user }: { user: User }) {
  const notify = useNotify()
  const { error, busy, onSubmit } = useRuleForm<keyof Profile>((values) => {
    run(updateProfile, { id: user.id, values })
    notify('Informations enregistrées.')
  })
  return (
    <form className="panel form-grid" onSubmit={onSubmit}>
      <h2 className="field-wide">Mes informations</h2>
      <Field label="Prénom" name="firstName" defaultValue={user.firstName} autoComplete="given-name" required />
      <Field label="Nom" name="lastName" defaultValue={user.lastName} autoComplete="family-name" required />
      <Field label="E-mail" name="email" type="email" defaultValue={user.email} autoComplete="email" />
      <Field label="Téléphone" name="phone" type="tel" defaultValue={user.phone} autoComplete="tel" />
      <Field wide label="Adresse" name="address" defaultValue={user.address} autoComplete="street-address" />
      <Field
        label="Date de naissance"
        name="birthDate"
        type="date"
        max={today()}
        defaultValue={user.birthDate}
        autoComplete="bday"
      />
      <Field label="Identifiant" name="username" defaultValue={user.username} autoComplete="username" required />
      <FormError message={error} />
      <div className="field-wide">
        <Button type="submit" disabled={busy}>
          Enregistrer
        </Button>
      </div>
    </form>
  )
}

function PasswordForm({ user }: { user: User }) {
  const notify = useNotify()
  const { error, busy, onSubmit } = useRuleForm<'current' | 'password' | 'confirmation'>(async (values, form) => {
    if (!(await checkPassword(values.current, user.passwordHash))) {
      throw new RuleError('Le mot de passe actuel est incorrect.')
    }
    checkNewPassword(values.password, values.confirmation)
    run(setPassword, { id: user.id, passwordHash: await hashPassword(values.password) })
    form.reset()
    notify('Mot de passe modifié.')
  })
  return (
    <form className="panel form-grid" onSubmit={onSubmit}>
      <h2 className="field-wide">Mot de passe</h2>
      <Field wide label="Mot de passe actuel" name="current" type="password" autoComplete="current-password" required />
      <Field
        label="Nouveau mot de passe"
        name="password"
        type="password"
        autoComplete="new-password"
        hint={`${MIN_PASSWORD} caractères au minimum`}
        required
      />
      <Field label="Confirmer" name="confirmation" type="password" autoComplete="new-password" required />
      <FormError message={error} />
      <div className="field-wide">
        <Button type="submit" disabled={busy}>
          Changer le mot de passe
        </Button>
      </div>
    </form>
  )
}
