import { Button } from '../../components/Button'
import { Dialog } from '../../components/Dialog'
import { ROLES } from '../../config'
import type { Role, User } from '../../domain/types'
import { changeRole, fullName } from '../../domain/users'
import { useAct } from '../messages/feedback'

const ROLE_EFFECTS: Record<Role, string> = {
  member: 'Cette personne ne pourra plus enregistrer de prêts ni modifier le catalogue.',
  librarian: 'Cette personne pourra enregistrer les prêts et modifier le catalogue.',
  admin: 'Cette personne pourra aussi gérer tous les comptes.',
}

interface RoleDialogProps {
  user: User
  /** Rôle demandé. */
  role: Role
  onClose: () => void
}

export function RoleDialog({ user, role, onClose }: RoleDialogProps) {
  const act = useAct()
  const confirm = () => {
    act(changeRole, { id: user.id, role }, `${fullName(user)} : ${ROLES[role].toLowerCase()}.`)
    onClose()
  }
  return (
    <Dialog label="Changer le rôle" onClose={onClose}>
      <h2>
        {fullName(user)} : {ROLES[user.role].toLowerCase()} devient {ROLES[role].toLowerCase()}
      </h2>
      <p>{ROLE_EFFECTS[role]}</p>
      <div className="actions">
        <Button onClick={confirm}>Changer le rôle</Button>
        <Button variant="quiet" onClick={onClose}>
          Annuler
        </Button>
      </div>
    </Dialog>
  )
}
