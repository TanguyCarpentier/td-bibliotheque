# Médiathèque des Tilleuls

Gestion des prêts d'une petite médiathèque. Application React sans serveur : tout est dans `localStorage`.

- Contexte, règles et modèles : [docs/SPEC.md](docs/SPEC.md)
- Couleurs, boutons et textes : [docs/DESIGN.md](docs/DESIGN.md)
- Historique des bugs et limites : [AUDIT.md](AUDIT.md)

## Stack

Bun 1.4, Vite 8, React 19, TypeScript 7 (strict), Biome 2. CSS simple dans `src/styles.css`.

## Commandes

- `bun run dev` : serveur local
- `bun run check` : types, lint, tests, build. **À lancer avant de dire que c'est fini.**
- `bun run test:ui` : parcours dans Chrome, à lancer si l'interface change
- `bun run format` : mise en forme

## Où mettre le code

- `src/domain/` : règles métier, fonctions pures, sans React
- `src/store/` : état enregistré et hooks qui le lisent
- `src/features/<fonction>/` : pages et composants d'une fonction
- `src/components/` : seulement ce que plusieurs fonctions utilisent
- `src/config.ts` : durées, quotas, horaires, rôles

## Conventions

- Un composant par fichier, en PascalCase, avec une interface `XxxProps`.
- Une action qui change les données passe par une règle de `src/domain/`, qui vérifie elle-même les droits et lève une `RuleError`.
- Un bug corrigé ajoute un test qui échoue sans la correction.
- Textes affichés en français, vouvoiement.

## Interdits

- `any`, `@ts-ignore`, état modifié en place
- `<button>` avec des classes à la main : utiliser `Button`, `ButtonLink` ou `IconButton` (seule exception : le menu du compte)
- `useEffect` pour calculer une valeur déduite des props ou de l'état
- Stocker le nombre d'exemplaires disponibles : il se calcule
- Chiffres ou contenus inventés dans l'interface
- Nouvelle dépendance sans accord
