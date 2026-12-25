# Audit et refonte

État audité : commit `178f5d4`. Les constats marqués **[testé]** ont été reproduits dans le navigateur, ceux marqués **[lu]** viennent de la lecture du code.

## 1. Architecture

Avant : toute l'application tenait dans `src/main.jsx`, 215 lignes très denses qui mêlaient données, règles, stockage et affichage.

Conséquences :

- Les règles (quota, stock, droits) étaient écrites dans les boutons, donc absentes ailleurs et impossibles à tester.
- `available` était stocké et modifiable à la main, en plus des prêts : les deux se contredisaient.
- `vite` et son plugin étaient en `latest` : une installation future pouvait casser le projet.

Maintenant :

| Dossier | Rôle |
|---|---|
| `src/config.js` | Durée de prêt, quota, rôles, horaires |
| `src/domain/` | Règles métier : fonctions pures, testées, sans React |
| `src/data/` | Catalogue et état de départ |
| `src/store/` | Enregistrement dans le navigateur, synchronisation entre onglets |
| `src/ui/` | Composants partagés |
| `src/pages/` | Une page par fichier |
| `src/App.jsx` | Une seule table pour le menu et les droits d'accès |

La disponibilité est toujours calculée à partir des prêts et des réservations.

Deux garanties ajoutées ensuite :

- **Droits dans les règles.** Chaque règle vérifie qui agit (`src/domain/rights.js`). Masquer un bouton n'est plus la seule protection.
- **Plusieurs onglets.** L'état enregistré est relu avant chaque action : un onglet n'écrase plus le travail d'un autre.

## 2. Bugs de la version d'origine

### Bloquants

| Constat | Preuve | Correction |
|---|---|---|
| Un livre ajouté n'a pas d'identifiant : le deuxième écrase le premier | testé | Identifiant unique à la création |
| Ajouter 5 exemplaires n'en rend qu'un disponible | testé | Disponibilité calculée |
| 675 livres ont plus d'exemplaires disponibles que d'exemplaires | testé | Disponibilité calculée |
| Un adhérent emprunte deux fois le même livre | testé | Refusé |
| Les réservations ne sont ni visibles, ni annulables, ni traitées, et se cumulent | testé | File d'attente, mise de côté au retour, remise, annulation |
| Le seul administrateur peut perdre son rôle : plus personne ne gère les comptes | testé | Refusé |
| Un livre en cours de prêt peut être supprimé | testé | Refusé, et un livre retiré garde son historique |
| Mots de passe enregistrés en clair | testé | Empreintes PBKDF2 |
| Un bibliothécaire ne peut pas prêter un livre à un adhérent | lu | Prêt depuis la fiche du livre |
| Une grosse couverture peut saturer le stockage et planter l'application | lu | Image réduite, erreur affichée |

### Importants

- **[testé]** Mon compte accepte un prénom vide et un identifiant déjà pris.
- **[testé]** Un adhérent n'a aucune page pour ses emprunts et dates de retour.
- **[testé]** Un adhérent voit un bouton « Ajouter un livre » sans effet.
- **[testé]** Chiffres inventés à l'accueil (« 486 adhérents », « 127 emprunts »).
- **[testé]** « Bibliothèque ouverte » affiché un lundi, jour de fermeture.
- **[testé]** Le robot d'aide répond à côté : « Comment rendre un livre en retard ? » donne le nombre maximal d'emprunts.
- **[testé]** Sur 20 classiques, 8 ISBN désignent un autre livre (celui de *Candide* est celui du *Lion*).
- **[lu]** La page Prêts ne vérifie pas le rôle.
- **[lu]** La recherche tient compte des accents et ignore l'ISBN.
- **[lu]** Le catalogue s'arrête à 60 résultats, la gestion à 100, sans suite possible.
- **[lu]** Le raccourci ⌘K est affiché mais n'existe pas.
- **[lu]** Vider le champ mot de passe de Mon compte conserve le dernier caractère tapé.

## 3. UX et UI

Critique menée avec les règles du skill [Impeccable](https://github.com/pbakaus/impeccable), lues dans son dépôt officiel et appliquées à la main. Le skill n'est pas installé et son détecteur automatique n'a pas été lancé.

| Problème d'origine | Choix retenu |
|---|---|
| Accueil décoratif, identique pour tous | Adhérent : emprunts et réservations. Équipe : retards et réservations à remettre |
| Grille de gros chiffres | Listes simples, calculées sur les vraies données |
| 29 % des textes de l'accueil sous 12 px | Textes agrandis |
| Menu mobile réduit à des icônes sans nom | Onglets nommés, qui défilent |
| Fenêtres sans Échap ni gestion du focus | `<dialog>` natif |
| Changement de rôle immédiat au clic | Confirmation qui explique l'effet |
| Deux pages pour le même catalogue | Une seule, avec les actions selon le rôle |
| Caractères Unicode en guise d'icônes | Icônes SVG au même trait |

## 4. Retiré volontairement

- **Bouton anglais** : l'accueil restait en français.
- **Robot d'aide** : remplacé par la page Infos pratiques.
- **2 000 livres fictifs et résumés génériques** : remplacés par 128 vrais titres.

## 5. Vérifications

- `bun run test` : 32 tests des règles, des droits et de l'enregistrement, 0 échec. `bun run build` : réussi.
- `bun run test:ui` : 8 parcours dans un vrai Chrome, 0 échec. Connexion, aucun mot de passe affiché, inscription, emprunt, réservation jusqu'à la remise, prêt par l'équipe, pages interdites, largeur de 375 px.
- Contre-épreuve : en remettant volontairement des défauts (droits, touche Échap, onglets), les tests concernés échouent.
- Navigateur : parcours adhérent, bibliothécaire et administrateur, inscription, session conservée après rafraîchissement.
- Toutes les pages en vue administrateur à 375 px : aucun débordement horizontal.
- Thème sombre : contraste minimal mesuré de 7,3:1 sur le catalogue et la fiche d'un livre.
- Non vérifié : lecteur d'écran, téléphone réel, Firefox et Safari.

## 6. Limites

- **Pas de serveur.** Les données restent dans un seul navigateur et toute personne qui y a accès peut les modifier. Les mots de passe et les rôles ne sont pas une vraie sécurité : un usage réel demande un serveur et une base de données.
- Si deux onglets modifient la fiche du même livre, le dernier enregistrement l'emporte.
- Aucun e-mail n'est envoyé. Une réservation prête s'affiche sur l'accueil de l'adhérent.
- 40 livres sur 128 n'ont pas d'ISBN. Sans image, une couverture colorée s'affiche.
- Les données enregistrées par l'ancienne version ne sont pas reprises.
