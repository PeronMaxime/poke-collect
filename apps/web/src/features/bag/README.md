# Sac

Onglet « Sac » : les objets du joueur rangés en onglets et rubriques (réglés dans l'admin,
`balance.bag`), ses œufs et ses Bonbons ; les fenêtres qui utilisent un objet sur un Pokémon ; et
les invocations (Clé de Voûte → Spiritomb), suivies depuis le haut du sac.

## Fichiers

- `InventoryPage.tsx` : l'onglet ; une carte par objet (`ItemCard`) avec son bouton.
- `ItemPokemonPicker.tsx` : fenêtre commune « choisir des Pokémon pour un objet » (boîte filtrée à
  gauche, panneau de l'objet à droite) ; `HappinessDialog.tsx` (baie de bonheur, Super Bonbon) et
  `ReviveDialog.tsx` (Rappels) la remplissent.
- `ChestOpenDialog.tsx`, `ChestLootHover.tsx` : coffres de guilde (ouverture, contenu possible).
- `HeldItemsList.tsx` : rubrique « Objets tenus », un exemplaire par niveau et son amélioration.
- `SummonCombat.tsx` : invocations (effet `summon`) : bandeau du combat en cours, Pokémon vaincus
  qui attendent la Ball, fenêtres de départ, de combat, de capture et de défaite (celles des
  combats légendaires, `quests/LegendaryViews.tsx`, avec `source: { kind: 'summon' }`).

## Données

`useInventory` (`/api/inventory`), `useHeldItemStock` (`/api/held-items` : objets tenus
améliorés), `useCandies`, `useDaycare` (œufs du sac), `usePokemon`, `useLegendaryBattles`
(invocations : combat en cours, `summons`).

## Actions

- `applyItem` → `POST /api/pokemon/:id/use-item` (bonheur, niveau) ; `useRevive` (Rappels) ;
  `openChest` → `POST /api/items/open-chest` ; `upgradeBagHeldItem` →
  `POST /api/held-items/upgrade` ; `startSummonBattle` → `POST /api/items/:id/summon` (objet
  consommé), puis les routes des combats légendaires (`/api/legendary-battles/:id/...`).
- Après une action : `patchPokemon` et `setItemQuantity` corrigent le cache sans tout recharger.
