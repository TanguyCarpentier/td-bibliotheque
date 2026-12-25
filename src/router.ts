// Adresses du type #/catalogue?livre=book-12 : le bouton « Précédent » et l'actualisation fonctionnent.
import { useSyncExternalStore } from 'react'

// Une page par adresse. Le menu et les droits de chacune sont dans App.tsx.
export type PageId = 'accueil' | 'catalogue' | 'prets' | 'statistiques' | 'comptes' | 'aide' | 'compte'

const subscribe = (listener: () => void) => {
  window.addEventListener('hashchange', listener)
  return () => window.removeEventListener('hashchange', listener)
}

export function useRoute() {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash)
  const [path, search] = hash.replace(/^#\/?/, '').split('?')
  return { page: path || 'accueil', bookId: new URLSearchParams(search).get('livre') }
}

export const navigate = (page: PageId) => {
  window.location.hash = `/${page}`
}

// Ouvre la fiche par-dessus la page courante.
export const bookHref = (page: PageId, bookId: string) => `#/${page}?livre=${encodeURIComponent(bookId)}`
