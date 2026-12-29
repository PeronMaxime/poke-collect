# Expéditions

Onglet « Expéditions » : les zones de chaque région, le départ d'une équipe (durée libre, Balls
et baies emportées), l'expédition en cours (chemin animé, captures au fil de l'eau, fuyards
croisés) et le retour (révélation des captures et du butin).

## Fichiers

- `ExpeditionsPage.tsx` : l'onglet ; `ZoneCard.tsx` : une zone ; `ActiveExpedition.tsx`,
  `ExpeditionTrail.tsx` : une expédition en cours.
- `ActiveExpeditionGrid.tsx` : grille des expéditions en cours, cartes à glisser (au doigt, par la
  poignée ; au clavier, espace puis flèches) ; `slotOrder.ts` (testé) : ordre d'affichage des
  emplacements, propre au navigateur (`localStorage`), sans effet sur leur numéro au serveur.
- `zoneDex.ts` (testé) et `ZonePokemonSprite.tsx` : aspect d'un Pokémon selon le Pokédex (ombre,
  gris, couleur, chromatique), commun à la carte de zone et à l'aperçu du départ.
- `LaunchExpeditionDialog.tsx` et `launch/` : départ (`useLaunchExpedition`, aperçu calculé par
  `preview.ts`, testé ; réglages de la zone `zoneSettings.ts`).
- `ExpeditionRevealView.tsx`, `LootReveal.tsx`, `returnSummary.ts` (testé) : le retour.
- `questZones.ts` (testé) : zones qu'attend l'étape en cours d'une quête (expédition, objet de
  quête, capture dans la zone), signalées par l'étiquette « Quête » de `ZoneCard`.
- Bandeaux des zones (carte, départ, retour) : `common/ZoneBackdrop.tsx`, le paysage de l'habitat
  (`common/trailScenes.ts`) qui défile dans `ExpeditionTrail.tsx`, mais fixe.
- `zoneOrder.ts` (testé) : genre d'une zone (ordinaire, spéciale, de quête) d'après sa condition
  d'accès ; il donne l'ordre de la liste et l'habillage de la carte (`zone-special`, `zone-quest`
  dans `index.css`).
- `useExpeditionActions.ts` : réclamer, annuler, mettre en favori ; `AutoTransferSettings.tsx` :
  transfert automatique des captures (filtre global ou propre à la zone, espèces à garder ;
  stocké dans `expeditions.auto_transfer`, sans migration : le champ est en jsonb).

## Données

`useExpeditions` (`/api/expeditions`), `useQuests`, `usePokemon`, `useInventory`, `usePokedex`,
`useDexCatches`, `usePlayerProgress`, `usePlayerBonuses`.

## Actions

- `startExpedition` → `POST /api/expeditions` ; `claimExpedition`, `cancelExpedition`
  (`/api/expeditions/:id/…`) ; `setFavoriteZone` ; `chooseRegionStarter` → starter d'une région.
- Rechargements ciblés : `refreshAfterExpeditionStart`, `refreshAfterExpeditionClaim`.
