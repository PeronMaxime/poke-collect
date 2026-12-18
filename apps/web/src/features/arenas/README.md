# Arènes

Onglet « Arènes » (Aventure), ouvert avec Unys (`tabUnlocks.arenas`), en deux vues (`ViewTabs`) :

- **Défier** : les arènes ouvertes des autres dresseurs (ses profils secondaires de la bêta
  compris, pour essayer), avec la renommée de leur champion, son bilan et les enjeux du défi. L'équipe de
  l'arène reste secrète : la liste n'en dit rien.
- **Mon arène** : l'équipe qui la défend (Pokémon réservés tant qu'ils y sont), son ouverture aux
  défis, et le journal des combats livrés (pastille de l'onglet tant qu'il n'est pas lu), dont
  chaque ligne se déplie sur les deux équipes et leurs Pokémon mis K.O.

Le combat est l'écran commun `common/DungeonCombat.tsx` (bases `COMBAT_API.arenas`) ; l'ordinateur
joue l'équipe de l'arène. Les règles (enjeux Elo, Points Combat, délais) sont dans
`packages/game-core/src/arena.ts`, les réglages dans `balance.arenas`.

## Fichiers

- `ArenasPage.tsx` : l'onglet (renommées, vues, combat en cours, fenêtres).
- `useArenasPage.ts` : vue choisie, arène défiée, résultat à montrer, fenêtre du combat.
- `ChallengePanel.tsx` : la liste des arènes à défier (au repos, pause entre deux combats).
- `LaunchArenaDialog.tsx` : départ d'un défi (champion, équipe du joueur, enjeux).
- `MyArenaPanel.tsx` : l'équipe de son arène, son ouverture, le journal des défenses.
- `ArenaTeamBlock.tsx` : choix d'une équipe d'arène (ordre, attaques, règles), commun aux deux.
- `ArenaResult.tsx` : résultat d'un défi (issue, renommée, Points Combat, XP, K.O.).
- `arenaTexts.ts` : renommées, Points Combat et dates lisibles.

## Données

`useArenas` (`/api/arenas` : renommées, Points Combat, son arène, combat en cours, dernier
combat), `useArenaList` (`/api/arenas/list`), `useArenaJournal` (`/api/arenas/journal`),
`usePokemon`.

## Actions

- `saveArena` → `PUT /api/arenas/mine` ; recharge `arenas` et `pokemon`.
- `startArenaBattle` → `POST /api/arenas/:id/battles` ; recharge `arenas`, `arenaList`,
  `pokemon`.
- Ordres, fuite et réclamation du combat : `COMBAT_API.arenas` (`/api/arenas/battles/:id/*`).
- `markArenaBattleSeen`, `markArenaJournalSeen` : résultat et journal lus.
