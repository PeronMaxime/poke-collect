# Colonne des bâtiments

Colonne de droite sur grand écran : une fenêtre (« widget ») par bâtiment — Centre Pokémon,
pension, couveuse, Laboratoire, ferme, souterrains — qu'on peut déplacer, replier ou masquer (réglages propres à
l'appareil, `lib/widgets.ts`). Chaque fenêtre résume l'onglet du bâtiment et en reprend les
actions courantes.

## Fichiers

- `BuildingsColumn.tsx` : la colonne (ordre, glisser-déposer, menu « Widgets ») ; fixe pendant que
  la page défile, elle défile seule sous la souris quand elle dépasse la fenêtre.
- `CenterTile.tsx`, `DaycareTile.tsx`, `IncubatorTile.tsx`, `LaboratoryTile.tsx`, `FarmTile.tsx`,
  `UndergroundTile.tsx` : une fenêtre chacune (celle des souterrains ouvre la fenêtre de départ
  de l'onglet, `underground/DigDialog.tsx`) ; `tileParts.tsx` (cadre, en-tête, poignée), `tileIcons.tsx`.
- `AssistantCard.tsx` : assistant d'un poste (talent, effet, choix) ; `BuildingParts.tsx` :
  pièces communes aux fenêtres et aux onglets des bâtiments.

## Données

`useDaycare`, `useLaboratory`, `useFarm`, `useUnderground`, `useAssistants`, `usePokemon`, `useInventory`.

## Actions

- Les mêmes que les onglets : `useHeal`, `collectEggs`, `hatchEggs`, `incubateEggs`,
  `depositFossil`, `reviveFossils`, `plantBerry`, `harvestBerries`, `startDig`, `claimDigs`,
  `assignAssistant`…
- Chaque action ne recharge que ce qu'elle change (`refresh(queryClient, …)`).
