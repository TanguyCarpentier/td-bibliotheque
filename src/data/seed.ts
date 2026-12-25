// État de départ, utilisé tant que rien n'est enregistré dans le navigateur.
import { LOAN_DAYS } from '../config'
import { addDays } from '../domain/dates'
import type { Book, IsoDay, LibraryState, Loan, User } from '../domain/types'
import catalogue from './catalogue.json'

// Le genre est du simple texte dans le JSON : tests/catalogue.test.ts vérifie qu'il existe.
const titles = catalogue as Omit<Book, 'id' | 'copies'>[]

// Mots de passe de démonstration : voir README.
const users: User[] = [
  {
    id: 'admin',
    firstName: 'Claire',
    lastName: 'Administratrice',
    email: 'admin@tilleuls.fr',
    phone: '01 00 00 00 01',
    address: '1 place des Tilleuls',
    birthDate: '1980-04-12',
    username: 'admin',
    role: 'admin',
    passwordHash: '354530ba350264254013b7588a4d8bc9:39c544cc12f211b02a933e262dc66c006efc0a728c4aee426470b7e6613159dd',
  },
  {
    id: 'josiane',
    firstName: 'Josiane',
    lastName: 'Martin',
    email: 'josiane@tilleuls.fr',
    phone: '01 00 00 00 02',
    address: '2 rue des Tilleuls',
    birthDate: '1972-09-18',
    username: 'josiane',
    role: 'librarian',
    passwordHash: '431741ad9e99dcc67b9d4216d1b55d77:e05de164f6395c0da166581c4a5f55174c808f29d227f99c4824d0a0d6ae15e0',
  },
  {
    id: 'nathalie',
    firstName: 'Nathalie',
    lastName: 'Durand',
    email: 'nathalie@tilleuls.fr',
    phone: '01 00 00 00 03',
    address: '3 rue des Tilleuls',
    birthDate: '1978-03-22',
    username: 'nathalie',
    role: 'librarian',
    passwordHash: '6763b25dc7bcfb96d3dc5f7a9cdb6e8c:a4c797c1861ac0547c78bfbe0800c640a772079c0795e4f7961562b7a7ec5242',
  },
  {
    id: 'camille',
    firstName: 'Camille',
    lastName: 'Bernard',
    email: 'camille@email.fr',
    phone: '06 10 20 30 40',
    address: '4 avenue Victor Hugo',
    birthDate: '1995-06-11',
    username: 'camille',
    role: 'member',
    passwordHash: '9209d6f88d0ebc7868c1c20cccd8141e:c0f7e99f5bc1baa9a9d4f787afff568a2a0f955cce88a79ab17b89b1832fbe3e',
  },
  {
    id: 'lucas',
    firstName: 'Lucas',
    lastName: 'Petit',
    email: 'lucas@email.fr',
    phone: '06 11 22 33 44',
    address: '5 rue du Parc',
    birthDate: '2001-11-04',
    username: 'lucas',
    role: 'member',
    passwordHash: '9e9eb1feed7562a2e3f8384c24286471:4e0010bdfeb7fd5ce3c81cff07cae9a8bc11806c5784eabf9c5e26d1c5adf1d5',
  },
]

export function createSeed(day: IsoDay): LibraryState {
  const books: Book[] = titles.map((book, index) => ({
    ...book,
    id: `book-${index + 1}`,
    copies: 1 + ((index * 7) % 4),
  }))
  const find = (title: string) => {
    const book = books.find((item) => item.title === title)
    if (!book) throw new Error(`Livre de démonstration introuvable : ${title}`)
    return book
  }
  // Un seul exemplaire du Petit Prince, pour montrer le parcours de réservation.
  find('Le Petit Prince').copies = 1

  const loan = (
    id: string,
    title: string,
    memberId: string,
    borrowedDaysAgo: number,
    returnedDaysAgo?: number,
  ): Loan => {
    const borrowedAt = addDays(day, -borrowedDaysAgo)
    return {
      id,
      bookId: find(title).id,
      memberId,
      borrowedAt,
      dueAt: addDays(borrowedAt, LOAN_DAYS),
      returnedAt: returnedDaysAgo === undefined ? null : addDays(day, -returnedDaysAgo),
    }
  }

  return {
    books,
    users,
    loans: [
      loan('loan-3', '1984', 'camille', 2),
      loan('loan-2', 'Les Misérables', 'lucas', 5),
      loan('loan-1', 'Le Petit Prince', 'camille', 23),
      loan('loan-4', 'Germinal', 'lucas', 40, 27),
    ],
    reservations: [
      {
        id: 'reservation-1',
        bookId: find('Le Petit Prince').id,
        memberId: 'lucas',
        createdAt: addDays(day, -3),
        status: 'waiting',
      },
    ],
  }
}
