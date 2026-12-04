# Laboratoire

Onglet du Laboratoire : on y dépose un fossile ; après quelques heures il redevient un Pokémon. Chaque
place a son assistant, dont le talent agit sur le fossile.

## Fichiers

- `LaboratoryPage.tsx` : l'onglet (places, fossiles du sac, où en trouver).

## Données

`useLaboratory` (`/api/laboratory`), `useInventory` (fossiles), `useAssistants`, `useNow`.

## Actions

- `depositFossil` → `POST /api/laboratory` ; `reviveFossils` → `POST /api/laboratory/revive` ;
  `withdrawFossil` → `DELETE /api/laboratory/:id`.
