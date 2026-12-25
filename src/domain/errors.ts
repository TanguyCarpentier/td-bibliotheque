// Refus d'une règle métier : le message est destiné à l'utilisateur.
export class RuleError extends Error {}

// Exécute l'action et donne le message de refus, ou '' si tout s'est bien passé.
export async function ruleMessage(action: () => unknown): Promise<string> {
  try {
    await action()
    return ''
  } catch (error) {
    if (error instanceof RuleError) return error.message
    throw error
  }
}
