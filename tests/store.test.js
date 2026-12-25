// Deux onglets ouverts en même temps : même localStorage, mais un état en mémoire chacun.
import { expect, test } from 'bun:test'
import { borrowBook } from '../src/domain/circulation.js'
import { changeRole } from '../src/domain/users.js'

const memory = () => {
  const items = new Map()
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => items.set(key, value),
    removeItem: (key) => items.delete(key),
  }
}
globalThis.localStorage = memory()
globalThis.sessionStorage = memory()
// L'événement « storage » n'arrive jamais ici : c'est le pire cas, un onglet pas encore prévenu.
globalThis.window = { addEventListener() {} }

// Un suffixe différent charge le module une seconde fois, comme un second onglet.
const one = await import('../src/store/store.js?onglet=1')
const two = await import('../src/store/store.js?onglet=2')
const lend = (tab, title, memberId) => {
  const book = tab.getState().books.find((item) => item.title === title)
  tab.run(borrowBook, { bookId: book.id, memberId, day: '2026-03-02' })
}

test('une action ne fait pas perdre celle d’un autre onglet', () => {
  one.signIn('josiane', false)
  two.signIn('nathalie', false)
  const before = one.getState().loans.length
  lend(one, 'Candide', 'camille')
  lend(two, 'Germinal', 'lucas')
  expect(two.getState().loans).toHaveLength(before + 2)
})

test('un droit retiré dans un onglet est refusé aussitôt dans l’autre', () => {
  one.signIn('admin', false)
  one.run(changeRole, { id: 'nathalie', role: 'member' })
  expect(() => lend(two, 'Candide', 'lucas')).toThrow('ne permet pas')
})
