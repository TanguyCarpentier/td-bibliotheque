# Spécification

## Contexte métier

Josiane et Nathalie, bibliothécaires, gèrent les prêts d'une petite médiathèque depuis le poste de l'accueil. Les adhérents consultent le catalogue, leurs emprunts et les horaires.

| Rôle           | Peut faire                                                                                                                          |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| Adhérent       | Chercher, réserver, annuler sa réservation, prolonger son prêt, modifier son profil                                                 |
| Bibliothécaire | Inscrire un adhérent, prêter, prolonger, enregistrer un retour, remettre une réservation, gérer le catalogue, voir les statistiques |
| Administrateur | Comme un bibliothécaire, plus les comptes : rôles et mots de passe                                                                  |

## Règles

Les valeurs sont dans `src/config.ts`.

- Prêt de 14 jours, 5 emprunts à la fois, un seul exemplaire du même livre par adhérent.
- Disponibles = exemplaires - prêts en cours - exemplaires mis de côté. Jamais stocké.
- Le prêt se fait à l'accueil, par l'équipe. À distance, l'adhérent réserve.
- 5 réservations à la fois. Un livre disponible est mis de côté tout de suite ; sinon l'adhérent entre dans la file.
- Un prêt se prolonge une seule fois, de 14 jours, s'il n'est pas en retard et si personne n'attend le livre.
- Au retour, l'exemplaire est mis de côté pour la première réservation en attente.
- Un livre prêté ou réservé ne peut pas être retiré. Un livre retiré reste dans l'historique.
- Il reste toujours au moins un administrateur.
- Un adhérent a au moins un e-mail ou un téléphone. Sa date de naissance n'est pas dans le futur.
- Identifiant, e-mail et ISBN sont uniques. L'ISBN est facultatif.

## Modèles

Définis dans `src/domain/types.ts` : `Book`, `User`, `Loan`, `Reservation`, réunis dans `LibraryState`.

- Date métier : texte `AAAA-MM-JJ`, fuseau local.
- Réservation : `waiting` si le livre n'est pas libre, `ready` quand il est mis de côté, `done` une fois remis, ou `cancelled`.

## Entrées et sorties

Une règle est une fonction pure : `(état, paramètres, personne connectée) => nouvel état`. Elle lève une `RuleError` si l'action est interdite ; son message est affiché tel quel.

Le magasin (`src/store/store.ts`) relit l'état enregistré, applique la règle, puis enregistre. Un onglet n'écrase donc pas le travail d'un autre.

Des données enregistrées illisibles ne sont pas jetées : elles sont mises de côté, l'équipe est prévenue, et un administrateur peut les télécharger.

## Écrans

| Adresse          | Écran                                               | Accès               |
| ---------------- | --------------------------------------------------- | ------------------- |
| `#/accueil`      | Mes emprunts, ou retards et réservations à remettre | Tous, selon le rôle |
| `#/catalogue`    | Recherche, filtres, fiche d'un livre                | Tous                |
| `#/prets`        | Prêts et réservations                               | Équipe              |
| `#/statistiques` | Statistiques                                        | Équipe              |
| `#/comptes`      | Comptes                                             | Administrateur      |
| `#/aide`         | Infos pratiques                                     | Tous                |
| `#/compte`       | Mon compte                                          | Tous                |

## Ce qu'il ne faut pas faire

- Présenter les mots de passe et les rôles comme une vraie sécurité : il n'y a pas de serveur.
- Ajouter un robot d'aide, une page de présentation ou des chiffres décoratifs.
- Dupliquer une règle dans un composant.
- Annoncer un e-mail ou une notification qui n'est pas envoyé.
