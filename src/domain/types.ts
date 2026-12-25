// Modèles de l'application. Les règles et les composants s'appuient tous sur ces types.
import type { GENRES, ROLES } from '../config'

export type Role = keyof typeof ROLES
export type Genre = (typeof GENRES)[number]

/** Date métier au format « AAAA-MM-JJ », dans le fuseau local. */
export type IsoDay = string

export interface Book {
  id: string
  title: string
  author: string
  /** Négative avant J.-C., null si elle est inconnue. */
  year: number | null
  genre: Genre
  copies: number
  isbn?: string
  summary?: string
  /** Numéro de couverture Open Library. */
  cover?: number
  /** Image ajoutée à la main, en data URL. */
  coverData?: string
  archived?: boolean
}

export interface Profile {
  firstName: string
  lastName: string
  username: string
  email: string
  phone: string
  address: string
  birthDate: string
}

export interface User extends Profile {
  id: string
  role: Role
  passwordHash: string
}

export interface Loan {
  id: string
  bookId: string
  memberId: string
  borrowedAt: IsoDay
  dueAt: IsoDay
  returnedAt: IsoDay | null
  /** Une seule prolongation par prêt. */
  extended?: boolean
}

export interface Reservation {
  id: string
  bookId: string
  memberId: string
  createdAt: IsoDay
  status: 'waiting' | 'ready' | 'done' | 'cancelled'
}

export interface LibraryState {
  books: Book[]
  users: User[]
  loans: Loan[]
  reservations: Reservation[]
}

/** Personne connectée. Absente quand personne ne l'est. */
export type Actor = Pick<User, 'id' | 'role'> | undefined

/** Règle métier : fonction pure qui donne le nouvel état, ou lève une RuleError. */
export type Rule<Params> = (state: LibraryState, params: Params, actor: Actor) => LibraryState

// Saisies de formulaire : du texte, vérifié puis converti par les règles.
export interface BookInput {
  title: string
  author: string
  genre: string
  copies: string
  year?: string
  isbn?: string
  summary?: string
  coverData?: string
}

export type ProfileInput = Pick<Profile, 'firstName' | 'lastName' | 'username'> & Partial<Profile>
