import { useMemo } from 'react'
import { useLibrary } from './store'

// Retrouve le livre et l'adhérent d'un prêt ou d'une réservation.
export function useLookup() {
  const { books, users } = useLibrary().state
  return useMemo(() => {
    const booksById = new Map(books.map((book) => [book.id, book]))
    const usersById = new Map(users.map((user) => [user.id, user]))
    return {
      bookOf: ({ bookId }: { bookId: string }) => {
        const book = booksById.get(bookId)
        // Un livre retiré est archivé, jamais effacé : son absence est un défaut, pas un cas d'usage.
        if (!book) throw new Error(`Livre introuvable : ${bookId}`)
        return book
      },
      memberOf: ({ memberId }: { memberId: string }) => usersById.get(memberId),
    }
  }, [books, users])
}
