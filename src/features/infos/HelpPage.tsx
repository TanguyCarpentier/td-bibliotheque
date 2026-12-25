import { LOAN_DAYS, MAX_LOANS, MAX_RESERVATIONS } from '../../config'
import { weeklyHours } from '../../domain/hours'

export function HelpPage() {
  const todayIndex = new Date().getDay()
  return (
    <>
      <h1>Infos pratiques</h1>
      <section>
        <h2>Horaires</h2>
        <table className="hours">
          <tbody>
            {weeklyHours().map(({ day, name, label }) => (
              <tr key={day} className={day === todayIndex ? 'is-today' : undefined}>
                <th scope="row">{name}</th>
                <td>{label}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="prose">
        <h2>Emprunter</h2>
        <p>
          Les prêts se font à l’accueil. Vous pouvez garder {MAX_LOANS} livres à la fois, pendant {LOAN_DAYS} jours. La
          date de retour est affichée sur votre page d’accueil.
        </p>
        <h2>Réserver</h2>
        <p>
          Réservez depuis la fiche du livre, jusqu’à {MAX_RESERVATIONS} livres à la fois. S’il est disponible, il est
          mis de côté tout de suite. Sinon, il l’est à son retour pour la première personne de la file, et votre page
          d’accueil l’indique.
        </p>
        <h2>Prolonger</h2>
        <p>
          Vous pouvez prolonger un prêt de {LOAN_DAYS} jours, une seule fois, depuis votre page d’accueil. Ce n’est pas
          possible si le livre est en retard ou si quelqu’un l’attend.
        </p>
        <h2>Rendre</h2>
        <p>Déposez le livre à l’accueil, même en retard : un bibliothécaire enregistre le retour.</p>
        <h2>Mot de passe oublié</h2>
        <p>Adressez-vous à l’accueil : un administrateur vous donnera un mot de passe temporaire.</p>
      </section>
    </>
  )
}
