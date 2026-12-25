// État de l'application, enregistré dans localStorage et synchronisé entre onglets.
import { useSyncExternalStore } from 'react'
import { createSeed } from '../data/seed.js'
import { today } from '../domain/dates.js'
import { RuleError } from '../domain/errors.js'

const DATA_KEY = 'tilleuls-data-v2'
const SESSION_KEY = 'tilleuls-session-v2'
const listeners = new Set()

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(DATA_KEY))
    if (saved?.books && saved.users && saved.loans && saved.reservations) return saved
  } catch {
    // Données illisibles : on repart de l'état de départ.
  }
  return createSeed(today())
}

const readSession = () => sessionStorage.getItem(SESSION_KEY) ?? localStorage.getItem(SESSION_KEY)

let snapshot = { state: load(), userId: readSession() }

function publish(next) {
  snapshot = { ...snapshot, ...next }
  listeners.forEach((listener) => listener())
}

window.addEventListener('storage', (event) => {
  if (event.key === DATA_KEY || event.key === null) publish({ state: load() })
  if (event.key === SESSION_KEY || event.key === null) publish({ userId: readSession() })
})

export const getState = () => snapshot.state

// Applique une règle métier puis enregistre. Si l'enregistrement échoue, rien ne change.
// L'état est relu avant d'agir : un autre onglet a pu le modifier, et sa modification serait écrasée.
export function run(action, params) {
  const current = load()
  const actor = current.users.find((user) => user.id === snapshot.userId)
  const state = action(current, params, actor)
  try {
    localStorage.setItem(DATA_KEY, JSON.stringify(state))
  } catch {
    throw new RuleError('Enregistrement impossible : l’espace de stockage du navigateur est plein ou bloqué.')
  }
  publish({ state })
}

export function signIn(userId, remember) {
  signOut()
  ;(remember ? localStorage : sessionStorage).setItem(SESSION_KEY, userId)
  publish({ userId })
}

export function signOut() {
  sessionStorage.removeItem(SESSION_KEY)
  localStorage.removeItem(SESSION_KEY)
  publish({ userId: null })
}

const subscribe = (listener) => {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function useLibrary() {
  const { state, userId } = useSyncExternalStore(subscribe, () => snapshot)
  return { state, user: state.users.find((item) => item.id === userId) ?? null }
}
