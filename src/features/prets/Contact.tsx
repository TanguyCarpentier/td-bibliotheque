import type { User } from '../../domain/types'
import { fullName } from '../../domain/users'

// Nom de l'adhérent, avec de quoi le joindre en un clic.
export function Contact({ member }: { member: User | undefined }) {
  if (!member) return fullName(member)
  return (
    <>
      {fullName(member)}
      {member.phone && (
        <>
          , <a href={`tel:${member.phone.replace(/\s/g, '')}`}>{member.phone}</a>
        </>
      )}
      {member.email && (
        <>
          , <a href={`mailto:${member.email}`}>{member.email}</a>
        </>
      )}
    </>
  )
}
