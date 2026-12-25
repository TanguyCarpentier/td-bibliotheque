// Deux onglets ouverts en même temps : même localStorage, mais un état en mémoire chacun.
import { expect, test } from 'bun:test'
import { borrowBook } from '../src/domain/circulation'
import { changeRole } from '../src/domain/users'
import { must } from './must'

function memory(): Storage {
  const items = new Map<string, string>()
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => void items.set(key, value),
    removeItem: (key) => void items.delete(key),
    clear: () => items.clear(),
    key: (index) => [...items.keys()][index] ?? null,
    get length() {
      return items.size
    },
  }
}
// L'événement « storage » n'arrive jamais ici : c'est le pire cas, un onglet pas encore prévenu.
Object.assign(globalThis, { localStorage: memory(), sessionStorage: memory(), window: { addEventListener() {} } })

type Tab = typeof import('../src/store/store')
// Un suffixe différent charge le module une seconde fois, comme un second onglet.
const openTab = (number: number): Promise<Tab> => import(`../src/store/store.ts?onglet=${number}`)
const one = await openTab(1)
const two = await openTab(2)
const lend = (tab: Tab, title: string, memberId: string) => {
  const book = must(tab.getState().books.find((item) => item.title === title))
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

test('des données illisibles sont signalées et gardées de côté', async () => {
  for (const [index, broken] of ['{"books":[', '{"books":{}}', 'null'].entries()) {
    localStorage.clear()
    localStorage.setItem('tilleuls-data-v2', broken)
    const tab = await openTab(10 + index)
    expect(tab.getState().books.length).toBeGreaterThan(0)
    expect(tab.readDamagedData()).toBe(broken)
    // La copie survit aux enregistrements suivants, jusqu'à sa suppression volontaire.
    tab.signIn('josiane', false)
    lend(tab, 'Candide', 'camille')
    expect(tab.readDamagedData()).toBe(broken)
    tab.deleteDamagedData()
    expect(tab.readDamagedData()).toBe('')
  }
})
