// Qui a le droit de faire quoi. Chaque règle reçoit la personne connectée (actor) et vérifie ici son droit.
import { RuleError } from './errors.js'

const check = (allowed) => {
  if (!allowed) throw new RuleError('Votre compte ne permet pas cette action.')
}
const isStaff = (actor) => actor?.role === 'librarian' || actor?.role === 'admin'

export const requireStaff = (actor) => check(isStaff(actor))
export const requireAdmin = (actor) => check(actor?.role === 'admin')
export const requireSelf = (actor, userId) => check(actor && actor.id === userId)
export const requireSelfOrStaff = (actor, userId) => check(actor && (actor.id === userId || isStaff(actor)))
export const requireSelfOrAdmin = (actor, userId) => check(actor && (actor.id === userId || actor.role === 'admin'))
