import { OPENING_HOURS } from '../config.js'

export const DAY_NAMES = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi']

export function openingStatus(now = new Date()) {
  const hour = now.getHours() + now.getMinutes() / 60
  const slot = OPENING_HOURS[now.getDay()]
  if (slot && hour >= slot[0] && hour < slot[1]) {
    return { open: true, label: `Ouvert, ferme à ${slot[1]} h` }
  }
  for (let offset = 0; offset <= 7; offset += 1) {
    const day = (now.getDay() + offset) % 7
    const next = OPENING_HOURS[day]
    if (!next || (offset === 0 && hour >= next[0])) continue
    const when = offset === 0 ? 'aujourd’hui' : offset === 1 ? 'demain' : DAY_NAMES[day]
    return { open: false, label: `Fermé, ouvre ${when} à ${next[0]} h` }
  }
  return { open: false, label: 'Fermé' }
}

// De lundi à dimanche, pour l'affichage.
export const weeklyHours = () =>
  [1, 2, 3, 4, 5, 6, 0].map((day) => {
    const slot = OPENING_HOURS[day]
    return { day, name: DAY_NAMES[day], label: slot ? `${slot[0]} h – ${slot[1]} h` : 'Fermé' }
  })
