// Adresses du type #/catalogue?livre=book-12 : le bouton « Précédent » et l'actualisation fonctionnent.
import { useSyncExternalStore } from 'react'

const subscribe = (listener) => {
  window.addEventListener('hashchange', listener)
  return () => window.removeEventListener('hashchange', listener)
}

export function useRoute() {
  const hash = useSyncExternalStore(subscribe, () => window.location.hash)
  const [path, search] = hash.replace(/^#\/?/, '').split('?')
  return { page: path || 'accueil', bookId: new URLSearchParams(search).get('livre') }
}

export const navigate = (page) => { window.location.hash = `/${page}` }

// Ouvre la fiche par-dessus la page courante.
export const bookHref = (page, bookId) => `#/${page}?livre=${encodeURIComponent(bookId)}`
