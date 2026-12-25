# Audit et refonte

État audité : commit `178f5d4`. Les constats marqués **[testé]** ont été reproduits dans le navigateur, ceux marqués **[lu]** viennent de la lecture du code.

## 1. Architecture

Avant : toute l'application tenait dans `src/main.jsx`, 215 lignes très denses qui mêlaient données, règles, stockage et affichage.

Conséquences :

- Les règles (quota, stock, droits) étaient écrites dans les boutons, donc absentes ailleurs et impossibles à tester.
- `available` était stocké et modifiable à la main, en plus des prêts : les deux se contredisaient.
- `vite` et son plugin étaient en `latest` : une installation future pouvait casser le projet.

Maintenant :

| Dossier           | Rôle                                                             |
| ----------------- | ---------------------------------------------------------------- |
| `src/config.ts`   | Durée de prêt, quota, rôles, horaires                            |
| `src/domain/`     | Types et règles métier : fonctions pures, testées, sans React    |
| `src/data/`       | Catalogue et état de départ                                      |
| `src/store/`      | Enregistrement dans le navigateur, synchronisation entre onglets |
| `src/features/`   | Un dossier par fonction : catalogue, prêts, comptes, etc.        |
| `src/components/` | Seulement les composants utilisés par plusieurs fonctions        |
| `src/App.tsx`     | Une seule table pour le menu et les droits d'accès               |

La disponibilité est toujours calculée à partir des prêts et des réservations.

Deux garanties ajoutées ensuite :

- **Droits dans les règles.** Chaque règle vérifie qui agit (`src/domain/rights.ts`). Masquer un bouton n'est plus la seule protection.
- **Plusieurs onglets.** L'état enregistré est relu avant chaque action : un onglet n'écrase plus le travail d'un autre.

## 2. Bugs de la version d'origine

### Bloquants

| Constat                                                                          | Preuve | Correction                                                 |
| -------------------------------------------------------------------------------- | ------ | ---------------------------------------------------------- |
| Un livre ajouté n'a pas d'identifiant : le deuxième écrase le premier            | testé  | Identifiant unique à la création                           |
| Ajouter 5 exemplaires n'en rend qu'un disponible                                 | testé  | Disponibilité calculée                                     |
| 675 livres ont plus d'exemplaires disponibles que d'exemplaires                  | testé  | Disponibilité calculée                                     |
| Un adhérent emprunte deux fois le même livre                                     | testé  | Refusé                                                     |
| Les réservations ne sont ni visibles, ni annulables, ni traitées, et se cumulent | testé  | File d'attente, mise de côté au retour, remise, annulation |
| Le seul administrateur peut perdre son rôle : plus personne ne gère les comptes  | testé  | Refusé                                                     |
| Un livre en cours de prêt peut être supprimé                                     | testé  | Refusé, et un livre retiré garde son historique            |
| Mots de passe enregistrés en clair                                               | testé  | Empreintes PBKDF2                                          |
| Un bibliothécaire ne peut pas prêter un livre à un adhérent                      | lu     | Prêt depuis la fiche du livre                              |
| Une grosse couverture peut saturer le stockage et planter l'application          | lu     | Image réduite, erreur affichée                             |

### Importants

- **[testé]** Mon compte accepte un prénom vide et un identifiant déjà pris.
- **[testé]** Un adhérent n'a aucune page pour ses emprunts et dates de retour.
- **[testé]** Un adhérent voit un bouton « Ajouter un livre » sans effet.
- **[testé]** Chiffres inventés à l'accueil (« 486 adhérents », « 127 emprunts »).
- **[testé]** « Bibliothèque ouverte » affiché un lundi, jour de fermeture.
- **[testé]** Le robot d'aide répond à côté : « Comment rendre un livre en retard ? » donne le nombre maximal d'emprunts.
- **[testé]** Sur 20 classiques, 8 ISBN désignent un autre livre (celui de _Candide_ est celui du _Lion_).
- **[lu]** La page Prêts ne vérifie pas le rôle.
- **[lu]** La recherche tient compte des accents et ignore l'ISBN.
- **[lu]** Le catalogue s'arrête à 60 résultats, la gestion à 100, sans suite possible.
- **[lu]** Le raccourci ⌘K est affiché mais n'existe pas.
- **[lu]** Vider le champ mot de passe de Mon compte conserve le dernier caractère tapé.

### Trouvés ensuite, dans la version refaite

Reproduits dans le navigateur avant correction, puis couverts par un test qui échoue si le bug revient.

- **[testé]** « Ouvert, ferme à 18 h » restait affiché après 18 h tant que la page n'était pas rechargée. L'heure est maintenant relue chaque minute.
- **[testé]** Cliquer sur la barre de défilement de « Ajouter un livre » fermait la fenêtre et effaçait la saisie. Un clic à côté ne ferme plus ce formulaire.

### Manques comblés

- **L'équipe inscrit un adhérent** à l'accueil, même sans e-mail. L'identifiant et le mot de passe temporaire sont créés pour lui.
- **Un prêt se prolonge** une fois, s'il n'est pas en retard et si personne n'attend le livre.
- **Un adhérent n'emprunte plus à distance** : il réserve, et le livre est mis de côté.
- Échap et la croix demandent confirmation avant d'effacer une saisie.
- Une date de naissance future est refusée.
- Des données illisibles sont signalées et gardées de côté, au lieu d'être remplacées sans rien dire.
- `bun run dev` rechargeait la page en boucle sur un disque synchronisé (pCloud) : Vite compare maintenant la date des fichiers.

## 3. UX et UI

Critique menée avec les règles du skill [Impeccable](https://github.com/pbakaus/impeccable), lues dans son dépôt officiel et appliquées à la main. Le skill n'est pas installé et son détecteur automatique n'a pas été lancé.

| Problème d'origine                       | Choix retenu                                                                     |
| ---------------------------------------- | -------------------------------------------------------------------------------- |
| Accueil décoratif, identique pour tous   | Adhérent : emprunts et réservations. Équipe : retards et réservations à remettre |
| Grille de gros chiffres                  | Listes simples, calculées sur les vraies données                                 |
| 29 % des textes de l'accueil sous 12 px  | Textes agrandis                                                                  |
| Menu mobile réduit à des icônes sans nom | Onglets nommés, qui défilent                                                     |
| Fenêtres sans Échap ni gestion du focus  | `<dialog>` natif                                                                 |
| Changement de rôle immédiat au clic      | Confirmation qui explique l'effet                                                |
| Deux pages pour le même catalogue        | Une seule, avec les actions selon le rôle                                        |
| Caractères Unicode en guise d'icônes     | Icônes SVG au même trait                                                         |

## 4. Retiré volontairement

- **Bouton anglais** : l'accueil restait en français.
- **Robot d'aide** : remplacé par la page Infos pratiques.
- **2 000 livres fictifs et résumés génériques** : remplacés par 128 vrais titres.

## 5. Vérifications

- `bun run check` : types stricts et lint sans erreur, 41 tests des règles, des droits et de l'enregistrement, build réussi.
- `bun run test:ui` : 15 parcours dans un vrai Chrome, 0 échec. Connexion, inscription en ligne et à l'accueil, réservation jusqu'à la remise, prolongation, données illisibles, prêt par l'équipe, pages interdites, fenêtres, horaires, largeur de 375 px.
- Un de ces parcours échouait parfois, car il cliquait avant la fin du filtrage. Il attend maintenant le résultat de la recherche.
- Contre-épreuve : en remettant volontairement des défauts (droits, touche Échap, onglets, horaires, fenêtre), les tests concernés échouent.
- Passage à TypeScript, avant les manques comblés : 14 captures comparées avant et après. Seuls changent le texte des horaires, qui dépend de l'heure, et l'astérisque « obligatoire » qui manquait sur le champ Genre.

Vérifié lors de la refonte précédente, non refait depuis :

- Navigateur : parcours adhérent, bibliothécaire et administrateur, inscription, session conservée après rafraîchissement.
- Toutes les pages en vue administrateur à 375 px : aucun débordement horizontal.
- Thème sombre : contraste minimal mesuré de 7,3:1 sur le catalogue et la fiche d'un livre.
- Non vérifié : lecteur d'écran, téléphone réel, Firefox et Safari.

## 6. Limites

- Un livre mis de côté le reste tant que personne ne le remet ou n'annule : il n'y a pas de délai de retrait.
- Aucune page ne permet de supprimer un compte.
- Seul un administrateur réinitialise un mot de passe oublié.
- **Pas de serveur.** Les données restent dans un seul navigateur et toute personne qui y a accès peut les modifier. Les mots de passe et les rôles ne sont pas une vraie sécurité : un usage réel demande un serveur et une base de données.
- Si deux onglets modifient la fiche du même livre, le dernier enregistrement l'emporte.
- Aucun e-mail n'est envoyé. Une réservation prête s'affiche sur l'accueil de l'adhérent.
- 40 livres sur 128 n'ont pas d'ISBN. Sans image, une couverture colorée s'affiche.
- Les données enregistrées par l'ancienne version ne sont pas reprises.
