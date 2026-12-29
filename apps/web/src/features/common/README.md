# Commun

Ce que plusieurs onglets partagent : le choix d'une équipe, l'écran de combat en temps réel
(dresseurs, donjons, légendaires), les onglets de région, les pièces des fenêtres.

## Fichiers

- `TeamPicker.tsx` et `teamPicker/` : choix d'une équipe (boîte filtrée, panneau, équipes
  enregistrées, conditions du départ dans `conditions.tsx`, testé).
- `DungeonCombat.tsx` et `combat/` : combat en temps réel (`useDungeonCombat`, arène, cartes des
  combattants dans leur forme du moment, avec `fighterInForm` pour les formes de combat, bulles
  d'événements ; `events.ts` testé) ; `CombatWindow.tsx` : sa fenêtre.
- `CombatTeamOrder.tsx` : ordre d'entrée et attaques avant le combat ; `TeamSection.tsx` :
  récapitulatif de l'équipe dans une fenêtre de départ.
- `RegionTabs.tsx` (onglets de région mémorisés), `dialogParts.tsx` (cadres et pièces des
  fenêtres), `WeatherIcon.tsx`, `XpPreview.tsx`, `zoneBanner.ts`.
- `ZoneBackdrop.tsx` et `trailScenes.ts` : fond des bandeaux de zone et de dresseur, un paysage en
  pixel art selon l'habitat (en ville pour un dresseur sans zone : arènes, Ligue).
- `ReportDialog.tsx` : signalement à la modération (motif, contexte facultatif, remerciement),
  depuis la fiche d'un dresseur et la discussion de guilde.
- `heldItems.tsx` : objets tenus à bonus possédés (`useOwnedHeldItems`), badge de niveau et texte
  du bonus, pour la fiche du PC, le Sac et les cartes des combattants.

## Données

`usePokemon`, `useTeams`, `useTags`, `useInventory`, `useHeldItemStock`, `usePlayerBonuses`.

## Actions

- Combat : `sendCombatOrder` (changer de Pokémon, utiliser un objet) et `endCombat` (réclamer ou
  fuir) sur la route de la famille du combat (`COMBAT_API`) ; `refreshAfterCombat` ensuite.
