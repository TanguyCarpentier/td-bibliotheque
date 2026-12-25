// « 1 livre », « 2 livres »
export const plural = (count: number, one: string, many = `${one}s`) =>
  `${count.toLocaleString('fr-FR')} ${count > 1 ? many : one}`
