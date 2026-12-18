# PC

Onglet « PC » : tous les Pokémon du joueur (recherche, filtres, tri, étiquettes), la fiche d'un
Pokémon et ce qu'on peut y faire : évoluer, Méga-Évoluer ou tenir un objet de forme (Orbe Bleu,
Météorites…), donner un objet tenu à bonus et l'améliorer, donner des Bonbons ou un objet,
verrouiller, transférer au Professeur, relâcher un légendaire. Le bouton « Équipes Pkmn » ouvre la
fenêtre des équipes enregistrées (un Pokémon n'appartient qu'à une équipe), reprises d'un clic dans
les fenêtres de départ ; elle remplace l'ancien onglet « Équipe Pkmn ».

## Fichiers

- `PcPage.tsx` : l'onglet ; `PcBrowser.tsx` : recherche, filtres et tri (`usePcBrowser`, repris
  par d'autres écrans) ; `transferMode.tsx`, `DuplicateSettings.tsx` : transfert en lot.
- `teams/` : la fenêtre « Équipes Pkmn » (`TeamsDialog.tsx`, état dans `useTeamsDialog.ts`) :
  équipes enregistrées, équipe en cours (ordre réglé en glissant) et grille du PC avec ses filtres.
- `sheet/` : la fiche d'un Pokémon (`PokemonDetail.tsx`, sections, actions, évolutions,
  `ItemUseDialog.tsx`) ; `EvolutionReveal.tsx` : animation d'une évolution ou d'une forme tenue.
  `MegaPanel` (`sheet/EvolutionPanels.tsx`) réunit Méga-Gemmes et objets de forme, servis par les
  mêmes routes (`/api/pokemon/:id/mega`). `sheet/HeldItemPanel.tsx` : carte de l'objet tenu à bonus et son bouton,
  qui ouvre `sheet/HeldItemDialog.tsx` (objet en cours, donner,
  changer, retirer, améliorer), à part de la Méga-Gemme (`/api/pokemon/:id/held-item`). Une
  Plaque peut changer la forme d'Arceus (Multi-Type) : le Pokédex est alors rechargé. La liste
  « Dans ton sac » ne montre que ce que le Pokémon peut tenir (`canHoldItem` : un objet de type, à
  un Pokémon de ce type ; les Plaques, à Arceus seul). Une évolution qui fait perdre le type rend
  l'objet (`returnedHeldItemId`, dit par `EvolutionReveal`).

## Données

`usePokemon` (`/api/pokemon`), `useTags`, `useTeams`, `useCandies`, `useInventory`, `useHeldItemStock`, `useQuests`,
`usePlayerProgress`.

## Actions

- `evolvePokemon`, `megaEvolvePokemon`, `revertMegaEvolution`, `giveCandies`, `applyItem`,
  `updatePokemon` (verrou, étiquettes), `transferPokemon` → `POST /api/pokemon/transfer`,
  `releaseLegendary` ; `useHeal`, `useRevive` ; `holdItem`, `removeHeldItem`,
  `upgradePokemonHeldItem` (objet tenu) ; `saveTeam` → `POST /api/teams` ou `PUT /api/teams/:id`,
  `deleteTeam` (équipes enregistrées).
