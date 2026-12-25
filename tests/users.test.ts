import { expect, test } from 'bun:test'
import { createSeed } from '../src/data/seed'
import { openingStatus } from '../src/domain/hours'
import { checkPassword, hashPassword, temporaryPassword } from '../src/domain/password'
import type { Actor, User } from '../src/domain/types'
import { changeRole, checkNewPassword, registerMember, suggestUsername, updateProfile } from '../src/domain/users'

const seed = createSeed('2026-03-02')
const ADMIN: Actor = { id: 'admin', role: 'admin' }
const values = { firstName: 'Nina', lastName: 'Roy', username: 'nina', email: 'nina@email.fr' }

test('inscription : champs obligatoires, identifiant et e-mail uniques', () => {
  const add = (change: Partial<User> = {}) =>
    registerMember(seed, { id: 'n', passwordHash: 'x', values: { ...values, ...change } })
  expect(add().users.at(-1)?.role).toBe('member')
  expect(add({ role: 'admin' }).users.at(-1)?.role).toBe('member')
  expect(() => add({ firstName: ' ' })).toThrow('obligatoires')
  expect(() => add({ username: ' CAMILLE ' })).toThrow('déjà utilisé')
  expect(() => add({ email: 'camille@email.fr' })).toThrow('déjà utilisée')
  expect(() =>
    updateProfile(seed, { id: 'lucas', values: { ...values, username: 'camille' } }, { id: 'lucas', role: 'member' }),
  ).toThrow('déjà utilisé')
})

test('profil : e-mail ou téléphone, date de naissance passée', () => {
  const add = (change: Partial<User>) =>
    registerMember(seed, { id: 'n', passwordHash: 'x', values: { ...values, ...change } })
  expect(() => add({ email: '' })).toThrow('e-mail ou un téléphone')
  const one = add({ email: '', phone: '06 00 00 00 00' })
  // Deux personnes sans e-mail ne sont pas en double.
  const second = { ...values, username: 'autre', email: '', phone: '07 00 00 00 00' }
  expect(registerMember(one, { id: 'm', passwordHash: 'x', values: second }).users).toHaveLength(seed.users.length + 2)
  expect(() => add({ birthDate: '2999-01-01' })).toThrow('futur')
  expect(add({ birthDate: '1990-01-01' }).users.at(-1)?.birthDate).toBe('1990-01-01')
})

test('identifiant proposé : sans accent ni espace, numéroté s’il est pris', () => {
  expect(suggestUsername(seed, ' Zoé ', 'Le Goff')).toBe('zoe.legoff')
  const taken = registerMember(seed, { id: 'z', passwordHash: 'x', values: { ...values, username: 'zoe.legoff' } })
  expect(suggestUsername(taken, 'Zoé', 'Le Goff')).toBe('zoe.legoff2')
})

test('il reste toujours un administrateur', () => {
  expect(() => changeRole(seed, { id: 'admin', role: 'member' }, ADMIN)).toThrow('au moins un administrateur')
  const two = changeRole(seed, { id: 'josiane', role: 'admin' }, ADMIN)
  expect(
    changeRole(two, { id: 'admin', role: 'librarian' }, ADMIN).users.find((user) => user.id === 'admin')?.role,
  ).toBe('librarian')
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
