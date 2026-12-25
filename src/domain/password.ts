// Empreinte PBKDF2 : évite de garder les mots de passe en clair dans le navigateur.
// Cela ne remplace pas une authentification côté serveur (voir README).
const toHex = (bytes: Uint8Array) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')

async function derive(password: string, salt: string) {
  const encoder = new TextEncoder()
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: encoder.encode(salt), iterations: 100_000 },
    key,
    256,
  )
  return toHex(new Uint8Array(bits))
}

export async function hashPassword(password: string) {
  const salt = toHex(crypto.getRandomValues(new Uint8Array(16)))
  return `${salt}:${await derive(password, salt)}`
}

export async function checkPassword(password: string, stored: string) {
  const [salt, hash] = stored.split(':')
  return (await derive(password, salt)) === hash
}

export const temporaryPassword = () => `Tilleuls-${toHex(crypto.getRandomValues(new Uint8Array(4)))}`
