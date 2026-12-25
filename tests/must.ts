// Pour les valeurs que le test sait présentes : échoue clairement si ce n'est pas le cas.
export function must<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('Valeur attendue absente')
  return value
}
