# Boutique

Onglet « Boutique » : achat d'objets (limites par jour, par semaine ou au total) et vente des
objets du sac. Les articles payés en Points Combat (`entry.currency === 'battlePoints'`) ont leur
onglet « Combat », le dernier des catégories, visible une fois l'onglet des arènes débloqué
(avant, le serveur les cache : pas de badge « Nouveau ! ») ; les
autres catégories ne listent que les articles en Poké Dollars (ceux en PC sont rangés dans la
catégorie `combat`, qui n'a donc pas d'onglet à elle).

## Fichiers

- `ShopPage.tsx` : l'onglet (articles, vente, boutique de combat, reçu d'achat).
- `shopLink.ts` : liens `#shop/money` (premier onglet) et `#shop/battlePoints` (onglet « Combat »),
  suivis depuis les soldes de l'en-tête ; l'ancre est consommée (retour à `#shop`).

## Données

`useShop`, `useInventory`.

## Actions

- `purchase` → `POST /api/shop/purchase` (recharge aussi `arenas`, qui affiche les Points Combat) ; `sellItem` → `POST /api/shop/sell` ; `markShopSeen`.
