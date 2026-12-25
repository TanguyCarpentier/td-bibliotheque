import { useState } from 'react'
import { Button } from '../../components/Button'
import { Dialog } from '../../components/Dialog'
import { hashPassword, temporaryPassword } from '../../domain/password'
import type { User } from '../../domain/types'
import { fullName, setPassword } from '../../domain/users'
import { useAct } from '../messages/feedback'

export function ResetDialog({ user, onClose }: { user: User; onClose: () => void }) {
  const act = useAct()
  const [password, setPasswordShown] = useState('')

  const reset = async () => {
    const next = temporaryPassword()
    if (act(setPassword, { id: user.id, passwordHash: await hashPassword(next) }, 'Mot de passe réinitialisé.'))
      setPasswordShown(next)
  }

  return (
    <Dialog label="Réinitialiser le mot de passe" closeOnOutsideClick={!password} onClose={onClose}>
      <h2>Mot de passe de {fullName(user)}</h2>
      {password ? (
        <>
          <p>Nouveau mot de passe, affiché une seule fois :</p>
          <p>
            <code className="secret">{password}</code>
          </p>
          <Button onClick={onClose}>J’ai noté le mot de passe</Button>
        </>
      ) : (
        <>
          <p>L’ancien mot de passe ne fonctionnera plus.</p>
          <div className="actions">
            <Button onClick={reset}>Réinitialiser</Button>
            <Button variant="quiet" onClick={onClose}>
              Annuler
            </Button>
          </div>
        </>
      )}
    </Dialog>
  )
}
