# Musée

Onglet du Musée : une salle par catégorie d'objets (réglée dans l'admin), choisie avec les flèches
‹ › ou sur le plan du Musée (pancarte plantée en bas à gauche de la salle) ; une page de plus de 12
objets a plusieurs alcôves, qu'on parcourt avec les flèches de bois plantées en bas à droite (une
seule à la première ou à la dernière : les alcôves ne bouclent pas). Dans une alcôve, les objets sont sur des piédestaux
de pierre en cercle sur une estrade, qu'on fait tourner (boutons, glisser, clic sur un piédestal) ;
l'objet de devant a sa plaque : stock du sac et bouton « Déposer ». Un objet exposé quitte le sac
pour toujours ; le dernier exemplaire demande un second clic. Une page remplie donne un bonus
permanent d'argent gagné en combat.

## Fichiers

- `MuseumPage.tsx` : l'onglet (page et alcôve affichées ; au sol devant l'estrade, la plaque de
  l'objet de devant et les boutons de rotation).
- `MuseumSign.tsx` : le panneau au mur (titre, flèches entre les pages, objets exposés de la
  page, barre d'avancée de toute la page, bonus) et le plan du Musée (liste des pages,
  avancée et bonus de chacune).
- `FloorSigns.tsx` : les panneaux de bois plantés au premier plan, dessinés dans la salle (pancarte
  du plan, flèches côte à côte vers l'alcôve voisine) et leurs boutons posés par-dessus.
- `roomSigns.ts` : forme des panneaux (planches en épaisseur vers le point de fuite, zones
  cliquables), selon la disposition de la salle (pur, testé).
- `MuseumScene.tsx` : la salle dessinée, un SVG sur toute la largeur de la colonne dont la hauteur
  suit la place restante dans la fenêtre (le sol remonte et le mur rétrécit, sans défiler) ; les
  boutons posés sur les piédestaux et ce qui s'y accroche (tailles en `cqw`, pour suivre la salle).
- `roomGeometry.ts` : découpe d'une page en alcôves (`pageAlcoves`), disposition selon la hauteur (`roomLayout`), places sur
  le cercle, faces des piédestaux (pur, testé).
- `roomBackdrop.ts` : décor de la salle pour sa hauteur (plafond, murs, lambris, tableaux s'il y a
  la place, parquet en perspective à un point de fuite, lustres), en liste de formes (pur).
- `useMuseumCarousel.ts` : rotation du cercle (animée, glisser calé sur un piédestal).

## Données

`useMuseum` (`/api/museum` : objets exposés, pages remplies), `useItemQuantities` ; les pages et
leurs objets viennent de `museumPages` (`@poke/game-core`).

## Actions

- `depositMuseumItem` → `POST /api/museum/deposit`, puis `refreshAfterMuseumDeposit` (sac et
  Musée, plus la progression quand le dépôt remplit une page).
