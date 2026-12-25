import { LOAN_DAYS, MAX_LOANS } from '../config.js'
import { weeklyHours } from '../domain/hours.js'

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
                <th scope="row">{name}</th><td>{label}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="prose">
        <h2>Emprunter</h2>
        <p>Vous pouvez garder {MAX_LOANS} livres à la fois, pendant {LOAN_DAYS} jours. La date de retour est affichée sur votre page d’accueil.</p>
        <h2>Réserver</h2>
        <p>Quand tous les exemplaires sont prêtés, réservez depuis la fiche du livre. Au retour, il est mis de côté pour la première personne de la file, et votre page d’accueil l’indique.</p>
        <h2>Rendre</h2>
        <p>Déposez le livre à l’accueil, même en retard : un bibliothécaire enregistre le retour.</p>
        <h2>Mot de passe oublié</h2>
        <p>Adressez-vous à l’accueil : un administrateur vous donnera un mot de passe temporaire.</p>
      </section>
    </>
  )
}
