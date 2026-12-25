// Les dates métier sont des chaînes « AAAA-MM-JJ » dans le fuseau local.
export function toIsoDay(date) {
  const pad = (value) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export const today = () => toIsoDay(new Date())

// Calcul en UTC pour ne pas dépendre du changement d'heure.
const toUtc = (day) => Date.parse(`${day}T00:00:00Z`)

export const addDays = (day, count) =>
  new Date(toUtc(day) + count * 86_400_000).toISOString().slice(0, 10)

export const daysBetween = (from, to) => Math.round((toUtc(to) - toUtc(from)) / 86_400_000)

const formatter = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
export const formatDay = (day) => (day ? formatter.format(toUtc(day)) : '—')
