import { MIN_PASSWORD, ROLES } from '../config'
import { memberLoans, memberReservations } from './circulation'
import { today } from './dates'
import { RuleError } from './errors'
import { requireAdmin, requireSelf, requireSelfOrAdmin } from './rights'
import { normalize } from './search'
import type { Actor, LibraryState, Profile, ProfileInput, Role, User } from './types'

export const fullName = (user: User | undefined) => (user ? `${user.firstName} ${user.lastName}` : 'Compte supprimé')

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase()

export const findByUsername = (state: LibraryState, username: string) =>
  state.users.find((user) => same(user.username, username))

export function checkNewPassword(password: string, confirmation: string) {
  if (password.length < MIN_PASSWORD)
    throw new RuleError(`Le mot de passe doit contenir au moins ${MIN_PASSWORD} caractères.`)
  if (password !== confirmation) throw new RuleError('Les deux mots de passe ne correspondent pas.')
}

function checkProfile(state: LibraryState, id: string, values: ProfileInput): Profile {
  const read = (key: keyof Profile) => (values[key] ?? '').trim()
  const profile: Profile = {
    firstName: read('firstName'),
    lastName: read('lastName'),
    username: read('username'),
    email: read('email'),
    phone: read('phone'),
    address: read('address'),
    birthDate: read('birthDate'),
  }
  if (!profile.firstName || !profile.lastName || !profile.username) {
    throw new RuleError('Prénom, nom et identifiant sont obligatoires.')
  }
  // Tout le monde n'a pas d'adresse e-mail, mais il faut pouvoir joindre l'adhérent.
  if (!profile.email && !profile.phone) throw new RuleError('Indiquez un e-mail ou un téléphone.')
  if (profile.birthDate > today()) throw new RuleError('La date de naissance est dans le futur.')
  if (profile.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(profile.email))
    throw new RuleError('L’adresse e-mail n’est pas valide.')
  const others = state.users.filter((user) => user.id !== id)
  if (others.some((user) => same(user.username, profile.username)))
    throw new RuleError('Cet identifiant est déjà utilisé.')
  if (profile.email && others.some((user) => same(user.email, profile.email)))
    throw new RuleError('Cette adresse e-mail est déjà utilisée.')
  return profile
}

// « Zoé Le Goff » donne « zoe.legoff », puis « zoe.legoff2 » si l'identifiant est pris.
export function suggestUsername(state: LibraryState, firstName: string, lastName: string) {
  const clean = (text: string) => normalize(text).replace(/[^a-z0-9]/g, '')
  const base = [clean(firstName), clean(lastName)].filter(Boolean).join('.') || 'adherent'
  let username = base
  for (let number = 2; findByUsername(state, username); number++) username = `${base}${number}`
  return username
}

// Seule action ouverte sans être connecté. Sert aussi à l'inscription faite à l'accueil.
export function registerMember(
  state: LibraryState,
  { id, values, passwordHash }: { id: string; values: ProfileInput; passwordHash: string },
): LibraryState {
  const profile = checkProfile(state, id, values)
  return { ...state, users: [...state.users, { id, ...profile, role: 'member', passwordHash }] }
}

export function updateProfile(
  state: LibraryState,
  { id, values }: { id: string; values: ProfileInput },
  actor: Actor,
): LibraryState {
  requireSelf(actor, id)
  const profile = checkProfile(state, id, values)
  return { ...state, users: state.users.map((user) => (user.id === id ? { ...user, ...profile } : user)) }
}

export function setPassword(
  state: LibraryState,
  { id, passwordHash }: { id: string; passwordHash: string },
  actor: Actor,
): LibraryState {
  requireSelfOrAdmin(actor, id)
  return { ...state, users: state.users.map((user) => (user.id === id ? { ...user, passwordHash } : user)) }
}

export function changeRole(state: LibraryState, { id, role }: { id: string; role: Role }, actor: Actor): LibraryState {
  requireAdmin(actor)
  const user = state.users.find((item) => item.id === id)
  if (!user || !ROLES[role]) throw new RuleError('Rôle inconnu.')
  if (user.role === 'admin' && role !== 'admin' && state.users.filter((item) => item.role === 'admin').length === 1) {
    throw new RuleError('Il doit rester au moins un administrateur.')
  }
  if (
    user.role === 'member' &&
    role !== 'member' &&
    (memberLoans(state, id).length || memberReservations(state, id).length)
  ) {
    throw new RuleError('Cet adhérent a des emprunts ou des réservations en cours.')
  }
  return { ...state, users: state.users.map((item) => (item.id === id ? { ...item, role } : item)) }
}
