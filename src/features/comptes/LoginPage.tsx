import { useState } from 'react'
import { Button } from '../../components/Button'
import { Field, FormError } from '../../components/Field'
import { useRuleForm } from '../../components/useRuleForm'
import { LIBRARY_NAME, MIN_PASSWORD } from '../../config'
import { RuleError } from '../../domain/errors'
import { checkPassword, hashPassword } from '../../domain/password'
import type { ProfileInput } from '../../domain/types'
import { checkNewPassword, findByUsername, registerMember } from '../../domain/users'
import { getState, run, signIn } from '../../store/store'
import type { Theme } from '../../store/useTheme'

interface LoginPageProps {
  /** « Ouvert, ferme à 18 h » */
  openingLabel: string
  theme: Theme
  onToggleTheme: () => void
}

export function LoginPage({ openingLabel, theme, onToggleTheme }: LoginPageProps) {
  const [registering, setRegistering] = useState(false)
  return (
    <main className="login">
      <h1>{LIBRARY_NAME}</h1>
      <p className="muted">{openingLabel}</p>
      {registering ? <RegisterForm /> : <SignInForm />}
      <p>
        {registering ? 'Déjà inscrit ?' : 'Pas encore inscrit ?'}{' '}
        <Button variant="link" onClick={() => setRegistering(!registering)}>
          {registering ? 'Se connecter' : 'Créer un compte'}
        </Button>
      </p>
      <p>
        <Button variant="link" onClick={onToggleTheme}>
          {theme === 'dark' ? 'Thème clair' : 'Thème sombre'}
        </Button>
      </p>
    </main>
  )
}

function SignInForm() {
  const { error, busy, onSubmit } = useRuleForm<'username' | 'password' | 'remember'>(async (values) => {
    const user = findByUsername(getState(), values.username)
    if (!user || !(await checkPassword(values.password, user.passwordHash))) {
      throw new RuleError('Identifiant ou mot de passe incorrect.')
    }
    signIn(user.id, Boolean(values.remember))
  })
  return (
    <form className="panel form-grid" onSubmit={onSubmit}>
      <h2 className="field-wide">Connexion</h2>
      <Field wide label="Identifiant" name="username" autoComplete="username" autoCapitalize="none" required />
      <Field wide label="Mot de passe" name="password" type="password" autoComplete="current-password" required />
      <label className="check field-wide">
        <input type="checkbox" name="remember" /> Rester connecté sur cet appareil
      </label>
      <FormError message={error} />
      <Button type="submit" className="field-wide" disabled={busy}>
        Se connecter
      </Button>
    </form>
  )
}

function RegisterForm() {
  const { error, busy, onSubmit } = useRuleForm<keyof ProfileInput | 'password' | 'confirmation'>(async (values) => {
    checkNewPassword(values.password, values.confirmation)
    const id = crypto.randomUUID()
    run(registerMember, { id, values, passwordHash: await hashPassword(values.password) })
    signIn(id, false)
  })
  return (
    <form className="panel form-grid" onSubmit={onSubmit}>
      <h2 className="field-wide">Créer un compte</h2>
      <Field label="Prénom" name="firstName" autoComplete="given-name" required />
      <Field label="Nom" name="lastName" autoComplete="family-name" required />
      <Field wide label="E-mail" name="email" type="email" autoComplete="email" required />
      <Field wide label="Identifiant" name="username" autoComplete="username" autoCapitalize="none" required />
      <Field
        label="Mot de passe"
        name="password"
        type="password"
        autoComplete="new-password"
        hint={`${MIN_PASSWORD} caractères au minimum`}
        required
      />
      <Field
        label="Confirmer le mot de passe"
        name="confirmation"
        type="password"
        autoComplete="new-password"
        required
      />
      <FormError message={error} />
      <Button type="submit" className="field-wide" disabled={busy}>
        Créer mon compte
      </Button>
    </form>
  )
}
