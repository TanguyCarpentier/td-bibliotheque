import type { IsoDay } from './types'

// Les dates métier sont des chaînes « AAAA-MM-JJ » dans le fuseau local.
export function toIsoDay(date: Date): IsoDay {
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export const today = () => toIsoDay(new Date())

// Calcul en UTC pour ne pas dépendre du changement d'heure.
const toUtc = (day: IsoDay) => Date.parse(`${day}T00:00:00Z`)

export const addDays = (day: IsoDay, count: number): IsoDay =>
  new Date(toUtc(day) + count * 86_400_000).toISOString().slice(0, 10)

export const daysBetween = (from: IsoDay, to: IsoDay) => Math.round((toUtc(to) - toUtc(from)) / 86_400_000)

const formatter = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
export const formatDay = (day: IsoDay) => formatter.format(toUtc(day))
