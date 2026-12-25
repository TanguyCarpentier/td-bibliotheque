# Médiathèque des Tilleuls

## Lancer l'application sous Windows

1. Installer [Bun](https://bun.sh/) si ce n'est pas déjà fait.
2. Ouvrir PowerShell dans ce dossier.
3. Exécuter `bun install`.
4. Exécuter `bun run dev`.
5. Ouvrir l'adresse affichée, généralement `http://localhost:5173`.

Pour arrêter le serveur, appuyer sur `Ctrl + C` dans PowerShell.

Le catalogue initial contient 128 livres. Les données sont enregistrées dans le navigateur. Les couvertures viennent d'Open Library quand Internet est disponible ; une couverture colorée s'affiche sinon.

Pour repartir de zéro, effacer les données du site dans le navigateur.

## Comptes de test

- Administrateur : `admin` / `admin123`
- Bibliothécaire Josiane : `josiane` / `josiane123`
- Bibliothécaire Nathalie : `nathalie` / `nathalie123`
- Adhérent Camille : `camille` / `camille123`
- Adhérent Lucas : `lucas` / `lucas123`

## Vérifier le code

- `bun run test` : tests des règles métier et des droits.
- `bun run test:ui` : parcours complets dans un vrai navigateur. Google Chrome doit être installé ; vos données ne sont pas touchées.
- `bun run build` : version de production dans `dist/`.

L'architecture, les bugs corrigés et les limites sont décrits dans [AUDIT.md](AUDIT.md).

L'application n'a pas de serveur : ses mots de passe et ses rôles servent à la démonstration, pas à protéger de vraies données.
