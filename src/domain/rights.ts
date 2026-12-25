// Qui a le droit de faire quoi. Chaque règle reçoit la personne connectée (actor) et vérifie ici son droit.
import { RuleError } from './errors'
import type { Actor } from './types'

const check = (allowed: boolean) => {
  if (!allowed) throw new RuleError('Votre compte ne permet pas cette action.')
}
const isStaff = (actor: Actor) => actor?.role === 'librarian' || actor?.role === 'admin'

export const requireStaff = (actor: Actor) => check(isStaff(actor))
export const requireAdmin = (actor: Actor) => check(actor?.role === 'admin')
export const requireSelf = (actor: Actor, userId: string) => check(actor?.id === userId)
export const requireSelfOrStaff = (actor: Actor, userId: string) => check(actor?.id === userId || isStaff(actor))
export const requireSelfOrAdmin = (actor: Actor, userId: string) =>
  check(actor?.id === userId || actor?.role === 'admin')
