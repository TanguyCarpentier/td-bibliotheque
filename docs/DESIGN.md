# Règles d'interface

Outil de travail : lisible, sobre, rapide. Le contenu passe avant la décoration.

## Couleurs

Uniquement les variables de `src/styles.css`, déclarées en clair et en sombre.

| Variable                      | Usage                                |
| ----------------------------- | ------------------------------------ |
| `--bg`, `--surface`, `--line` | Fond, blocs, bordures                |
| `--ink`, `--muted`            | Texte, texte secondaire              |
| `--accent`                    | Action principale, liens, focus      |
| `--late`, `--soon`, `--ok`    | Retard, bientôt à rendre, disponible |

Une couleur d'état accompagne toujours un texte : elle ne porte jamais l'information seule.

## Texte

- Police du système. Titres : 1,75 rem (`h1`) et 1,25 rem (`h2`). Jamais moins de 0,875 rem.
- Un bouton dit ce qu'il fait : « Enregistrer le retour », pas « Valider ».
- Une liste vide explique quoi faire.

## Composants

| Besoin                         | Composant                                                                                 |
| ------------------------------ | ----------------------------------------------------------------------------------------- |
| Action principale              | `<Button>`                                                                                |
| Action secondaire              | `<Button variant="quiet">`                                                                |
| Action destructrice            | `<Button variant="danger">`, avec confirmation                                            |
| Action discrète dans un texte  | `<Button variant="link">`                                                                 |
| Lien qui ressemble à un bouton | `<ButtonLink>`                                                                            |
| Icône seule                    | `<IconButton label="…">`                                                                  |
| Champ                          | `<Field>`, erreurs avec `<FormError>`                                                     |
| Fenêtre                        | `<Dialog>`, avec `guardInput` pour un formulaire : pas de saisie perdue sans confirmation |
| Livre dans une liste           | `<BookRow>`                                                                               |

## À éviter

- Dégradés, ombres décoratives, emojis en guise d'icônes
- Sur-titres au-dessus des titres, italique décoratif, texte en majuscules
- Grille de cartes avec de gros chiffres
- Animation sans utilité

## À vérifier

Clavier seul, focus visible, 375 px de large, thème sombre.
