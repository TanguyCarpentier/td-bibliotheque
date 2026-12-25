import { expect, test } from 'bun:test'
import { createSeed } from '../src/data/seed.js'
import { openingStatus } from '../src/domain/hours.js'
import { checkPassword, hashPassword, temporaryPassword } from '../src/domain/password.js'
import { changeRole, checkNewPassword, registerMember, updateProfile } from '../src/domain/users.js'

const seed = createSeed('2026-03-02')
const ADMIN = { id: 'admin', role: 'admin' }
const values = { firstName: 'Nina', lastName: 'Roy', username: 'nina', email: 'nina@email.fr' }

test('inscription : champs obligatoires, identifiant et e-mail uniques', () => {
  const add = (change) => registerMember(seed, { id: 'n', passwordHash: 'x', values: { ...values, ...change } })
  expect(add().users.at(-1).role).toBe('member')
  expect(add({ role: 'admin' }).users.at(-1).role).toBe('member')
  expect(() => add({ firstName: ' ' })).toThrow('obligatoires')
  expect(() => add({ username: ' CAMILLE ' })).toThrow('déjà utilisé')
  expect(() => add({ email: 'camille@email.fr' })).toThrow('déjà utilisée')
  expect(() => updateProfile(seed, { id: 'lucas', values: { ...values, username: 'camille' } }, { id: 'lucas', role: 'member' })).toThrow('déjà utilisé')
})

test('il reste toujours un administrateur', () => {
  expect(() => changeRole(seed, { id: 'admin', role: 'member' }, ADMIN)).toThrow('au moins un administrateur')
  const two = changeRole(seed, { id: 'josiane', role: 'admin' }, ADMIN)
  expect(changeRole(two, { id: 'admin', role: 'librarian' }, ADMIN).users.find((user) => user.id === 'admin').role).toBe('librarian')
})

test('un adhérent avec des emprunts ne change pas de rôle', () => {
  expect(() => changeRole(seed, { id: 'camille', role: 'librarian' }, ADMIN)).toThrow('en cours')
})

test('mots de passe : hachés, vérifiables, comptes de démonstration valides', async () => {
  const stored = await hashPassword('tilleul-2026')
  expect(stored).not.toContain('tilleul')
  expect(await checkPassword('tilleul-2026', stored)).toBe(true)
  expect(await checkPassword('autre', stored)).toBe(false)
  for (const user of seed.users) expect(await checkPassword(`${user.username}123`, user.passwordHash)).toBe(true)
  expect(() => checkNewPassword('court', 'court')).toThrow()
  expect(() => checkNewPassword('assez-long', 'different')).toThrow()
  expect(() => checkNewPassword(temporaryPassword(), '')).toThrow('correspondent')
})

test('un lundi, la médiathèque est fermée', () => {
  expect(openingStatus(new Date(2026, 2, 2, 15, 0)).open).toBe(false)
})
