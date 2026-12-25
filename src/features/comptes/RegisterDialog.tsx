import { useState } from 'react'
import { Button } from '../../components/Button'
import { Dialog } from '../../components/Dialog'
import { Field, FormError } from '../../components/Field'
import { useRuleForm } from '../../components/useRuleForm'
import { hashPassword, temporaryPassword } from '../../domain/password'
import { registerMember, suggestUsername } from '../../domain/users'
import { getState, run } from '../../store/store'

interface Created {
  name: string
  username: string
  password: string
}

// Inscription faite par l'équipe : l'identifiant et le mot de passe sont créés pour l'adhérent.
export function RegisterDialog({ onClose }: { onClose: () => void }) {
  const [created, setCreated] = useState<Created | null>(null)

  const { error, busy, onSubmit } = useRuleForm<'firstName' | 'lastName' | 'phone' | 'email'>(async (values) => {
    const password = temporaryPassword()
    const passwordHash = await hashPassword(password)
    const username = suggestUsername(getState(), values.firstName, values.lastName)
    run(registerMember, { id: crypto.randomUUID(), values: { ...values, username }, passwordHash })
    setCreated({ name: `${values.firstName} ${values.lastName}`, username, password })
  })

  if (created) {
    return (
      <Dialog key="created" label="Compte créé" closeOnOutsideClick={false} onClose={onClose}>
        <h2>Compte créé : {created.name}</h2>
        <p>À noter pour l’adhérent. Le mot de passe n’est affiché qu’une seule fois :</p>
        <p>
          Identifiant : <code className="secret">{created.username}</code>
        </p>
        <p>
          Mot de passe : <code className="secret">{created.password}</code>
        </p>
        <Button onClick={onClose}>J’ai noté ces informations</Button>
      </Dialog>
    )
  }

  return (
    <Dialog key="form" label="Inscrire un adhérent" guardInput onClose={onClose}>
      <form className="form-grid" onSubmit={onSubmit}>
        <h2 className="field-wide">Inscrire un adhérent</h2>
        <Field label="Prénom" name="firstName" autoComplete="off" required />
        <Field label="Nom" name="lastName" autoComplete="off" required />
        <Field label="Téléphone" name="phone" type="tel" autoComplete="off" />
        <Field label="E-mail" name="email" type="email" autoComplete="off" />
        <p className="muted field-wide">Un téléphone ou un e-mail suffit.</p>
        <FormError message={error} />
        <div className="actions field-wide">
          <Button type="submit" disabled={busy}>
            Inscrire
          </Button>
          <Button variant="quiet" onClick={onClose}>
            Annuler
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
