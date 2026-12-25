// Règles et textes de la médiathèque : un seul endroit à modifier.
export const LIBRARY_NAME = 'Médiathèque des Tilleuls'
export const LOAN_DAYS = 14
export const MAX_LOANS = 5
export const MAX_RESERVATIONS = 5
export const MIN_PASSWORD = 8
export const MAX_COPIES = 50

export const GENRES = [
  'Aventure',
  'Classique',
  'Conte',
  'Fantastique',
  'Histoire',
  'Jeunesse',
  'Mythologie',
  'Philosophie',
  'Poésie',
  'Policier',
  'Roman',
  'Romance',
  'Science-fiction',
  'Théâtre',
] as const

export const ROLES = { admin: 'Administrateur', librarian: 'Bibliothécaire', member: 'Adhérent' } as const

// Index = Date.getDay() (0 = dimanche). Heures entières [ouverture, fermeture], null = fermé.
export const OPENING_HOURS: ([number, number] | null)[] = [
  [14, 17],
  null,
  [10, 18],
  [10, 20],
  [10, 18],
  [10, 18],
  [10, 18],
]
