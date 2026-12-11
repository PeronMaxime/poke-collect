# Casino

Onglet du casino (Bâtiments), ouvert par la victoire contre Blanche, en deux vues (`ViewTabs`) :
la machine à sous à cinq lignes, puis le guichet des jetons et la boutique des lots. Tous les
réglages viennent de `balance.casino`.

## Fichiers

- `CasinoPage.tsx` : l'onglet (jetons de bienvenue, machine, guichet, lots, Pokémon reçu).
- `SlotMachine.tsx` : la borne au centre (son afficheur donne le gain de la partie), la table des
  gains à droite.
- `SlotCabinet.tsx` : le dessin de la borne, façon arcade : fronton lumineux, écran (neuf cases,
  flèches des lignes jouées à gauche, diagonales dans les coins, allumées quand la ligne gagne,
  lignes gagnantes tracées), afficheur, levier sur le flanc droit (c'est lui qui lance la partie)
  et mises en boutons ronds sur le repose-main.
- `useSlotMachine.ts` : mise choisie, partie demandée au serveur, animation des rouleaux (arrêts un
  à un sur la grille tirée par le serveur ; sans animation si le système demande moins de
  mouvement).
- `SlotSymbolIcon.tsx` : images des cinq symboles (icônes d'objets, dont la Maxi Pépite et le Gros
  Champi ; le 7 en texte) et du jeton.

## Données

`useCasino` (`/api/casino` : jetons, argent, jetons de bienvenue à récupérer), le contenu
(`ctx.balance.casino`).

## Actions

- `claimWelcomeCoins` → `POST /api/casino/welcome` (une seule fois).
- `buyCasinoCoins` → `POST /api/casino/coins` ; recharge `me` (argent de l'en-tête).
- `spinSlotMachine` → `POST /api/casino/spin` ; le solde est retouché dans le cache, sans relecture.
- `GET /api/casino` donne aussi `prizeIds` : les lots proposés au joueur (ceux d'une région pas
  encore débloquée sont cachés, condition `unlock` du lot).
- `claimCasinoPrize` → `POST /api/casino/prizes` ; recharge le sac, ou le PC et la progression pour
  un Pokémon (révélé par `HatchReveal`, `kind="prize"`).
