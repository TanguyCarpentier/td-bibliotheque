// État de l'application, enregistré dans localStorage et synchronisé entre onglets.
import { useSyncExternalStore } from 'react'
import { createSeed } from '../data/seed'
import { today } from '../domain/dates'
import { RuleError } from '../domain/errors'
import type { LibraryState, Rule } from '../domain/types'

const DATA_KEY = 'tilleuls-data-v2'
/** Copie des données devenues illisibles, gardée pour pouvoir les réparer. */
const DAMAGED_KEY = 'tilleuls-data-v2-illisible'
const SESSION_KEY = 'tilleuls-session-v2'
const listeners = new Set<() => void>()

function load(): LibraryState {
  const saved = localStorage.getItem(DATA_KEY)
  if (saved === null) return createSeed(today())
  try {
    const state = JSON.parse(saved)
    if ([state.books, state.users, state.loans, state.reservations].every(Array.isArray)) return state
  } catch {
    // JSON illisible : même traitement qu'un contenu inattendu, juste en dessous.
  }
  // On repart de l'état de départ, sans jeter l'original. Il est déplacé : deux copies pourraient ne pas tenir.
  localStorage.removeItem(DATA_KEY)
  localStorage.setItem(DAMAGED_KEY, saved)
  return createSeed(today())
}

const readSession = () => sessionStorage.getItem(SESSION_KEY) ?? localStorage.getItem(SESSION_KEY)

interface Snapshot {
  state: LibraryState
  userId: string | null
  /** Vrai tant que la copie de données illisibles n'a pas été supprimée. */
  damaged: boolean
}

const hasDamagedData = () => localStorage.getItem(DAMAGED_KEY) !== null

// load() passe en premier : c'est lui qui met de côté des données illisibles.
let snapshot: Snapshot = { state: load(), userId: readSession(), damaged: hasDamagedData() }

function publish(next: Partial<Snapshot>) {
  snapshot = { ...snapshot, ...next }
  for (const listener of listeners) listener()
}

window.addEventListener('storage', (event) => {
  if (event.key === DATA_KEY || event.key === null) publish({ state: load(), damaged: hasDamagedData() })
  if (event.key === DAMAGED_KEY) publish({ damaged: hasDamagedData() })
  if (event.key === SESSION_KEY || event.key === null) publish({ userId: readSession() })
})

export const getState = () => snapshot.state

// Applique une règle métier puis enregistre. Si l'enregistrement échoue, rien ne change.
// L'état est relu avant d'agir : un autre onglet a pu le modifier, et sa modification serait écrasée.
export function run<Params>(action: Rule<Params>, params: Params) {
  const current = load()
  const actor = current.users.find((user) => user.id === snapshot.userId)
  const state = action(current, params, actor)
  try {
    localStorage.setItem(DATA_KEY, JSON.stringify(state))
  } catch {
    throw new RuleError('Enregistrement impossible : l’espace de stockage du navigateur est plein ou bloqué.')
  }
  publish({ state, damaged: hasDamagedData() })
}

export const readDamagedData = () => localStorage.getItem(DAMAGED_KEY) ?? ''

export function deleteDamagedData() {
  localStorage.removeItem(DAMAGED_KEY)
  publish({ damaged: false })
}

export function signIn(userId: string, remember: boolean) {
  signOut()
  const storage = remember ? localStorage : sessionStorage
  storage.setItem(SESSION_KEY, userId)
  publish({ userId })
}

export function signOut() {
  sessionStorage.removeItem(SESSION_KEY)
  localStorage.removeItem(SESSION_KEY)
  publish({ userId: null })
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useLibrary() {
  const { state, userId, damaged } = useSyncExternalStore(subscribe, () => snapshot)
  return { state, user: state.users.find((item) => item.id === userId) ?? null, damaged }
}
