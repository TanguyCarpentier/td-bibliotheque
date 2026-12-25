import { MIN_PASSWORD, ROLES } from '../config.js'
import { memberLoans, memberReservations } from './circulation.js'
import { RuleError } from './errors.js'
import { requireAdmin, requireSelf, requireSelfOrAdmin } from './rights.js'

export const fullName = (user) => (user ? `${user.firstName} ${user.lastName}` : 'Compte supprimé')

const same = (a, b) => a.trim().toLowerCase() === b.trim().toLowerCase()

export const findByUsername = (state, username) => state.users.find((user) => same(user.username, username))

export function checkNewPassword(password, confirmation) {
  if (password.length < MIN_PASSWORD) throw new RuleError(`Le mot de passe doit contenir au moins ${MIN_PASSWORD} caractères.`)
  if (password !== confirmation) throw new RuleError('Les deux mots de passe ne correspondent pas.')
}

function checkProfile(state, id, values) {
  const profile = {}
  for (const key of ['firstName', 'lastName', 'username', 'email', 'phone', 'address', 'birthDate']) {
    profile[key] = (values[key] ?? '').trim()
  }
  if (!profile.firstName || !profile.lastName || !profile.username || !profile.email) {
    throw new RuleError('Prénom, nom, identifiant et e-mail sont obligatoires.')
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email)) throw new RuleError('L’adresse e-mail n’est pas valide.')
  const others = state.users.filter((user) => user.id !== id)
  if (others.some((user) => same(user.username, profile.username))) throw new RuleError('Cet identifiant est déjà utilisé.')
  if (others.some((user) => same(user.email, profile.email))) throw new RuleError('Cette adresse e-mail est déjà utilisée.')
  return profile
}

// Seule action ouverte sans être connecté.
export function registerMember(state, { id, values, passwordHash }) {
  const profile = checkProfile(state, id, values)
  return { ...state, users: [...state.users, { id, ...profile, role: 'member', passwordHash }] }
}

export function updateProfile(state, { id, values }, actor) {
  requireSelf(actor, id)
  const profile = checkProfile(state, id, values)
  return { ...state, users: state.users.map((user) => (user.id === id ? { ...user, ...profile } : user)) }
}

export function setPassword(state, { id, passwordHash }, actor) {
  requireSelfOrAdmin(actor, id)
  return { ...state, users: state.users.map((user) => (user.id === id ? { ...user, passwordHash } : user)) }
}

export function changeRole(state, { id, role }, actor) {
  requireAdmin(actor)
  const user = state.users.find((item) => item.id === id)
  if (!user || !ROLES[role]) throw new RuleError('Rôle inconnu.')
  if (user.role === 'admin' && role !== 'admin' && state.users.filter((item) => item.role === 'admin').length === 1) {
    throw new RuleError('Il doit rester au moins un administrateur.')
  }
  if (user.role === 'member' && role !== 'member' && (memberLoans(state, id).length || memberReservations(state, id).length)) {
    throw new RuleError('Cet adhérent a des emprunts ou des réservations en cours.')
  }
  return { ...state, users: state.users.map((item) => (item.id === id ? { ...item, role } : item)) }
}
