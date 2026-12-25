import { useEffect, useState } from 'react'

// Heure courante, relue chaque minute : sur le poste de l'accueil, la page reste ouverte toute la journée.
export function useNow(interval = 60_000) {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), interval)
    return () => clearInterval(timer)
  }, [interval])
  return now
}
