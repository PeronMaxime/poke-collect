# Musée

Onglet du Musée, en deux vues (onglets « Salle » et « Vitrine », la vue choisie retenue dans le
navigateur, `museum-view`).

**La salle est masquée pour l'instant** : son style trop différent du reste du jeu ne colle pas ;
elle reviendra peut-être avec la refonte graphique. Seule la vitrine s'affiche, sans onglets ; le
code de la salle reste en place. La rouvrir : remettre `'room'` dans `SHOWN_VIEWS`
(`MuseumPage.tsx`).

**Salle** : une salle par catégorie d'objets (réglée dans l'admin), choisie avec les flèches
‹ › ou sur le plan du Musée (pancarte plantée en bas à gauche de la salle) ; une page de plus de 12
objets a plusieurs alcôves, qu'on parcourt avec les flèches de bois plantées en bas à droite (une
seule à la première ou à la dernière : les alcôves ne bouclent pas). Dans une alcôve, les objets sont sur des piédestaux
de pierre en cercle sur une estrade, qu'on fait tourner (boutons, glisser, clic sur un piédestal) ;
l'objet de devant a sa plaque : stock du sac et bouton « Déposer ». Un objet exposé quitte le sac
pour toujours ; le dernier exemplaire demande un second clic. Une page remplie donne un bonus
permanent d'argent gagné en combat.

Sur téléphone (`useNarrow`, sous `sm`), les pancartes plantées sont trop petites à toucher et le
panneau cacherait l'estrade : panneau, barre du plan et des alcôves passent au-dessus de la salle,
la plaque et la rotation au-dessous, et la salle (`compact`) prend sa hauteur la plus basse,
recadrée sur l'estrade.

**Vitrine** : tous les objets de la page (alcôves confondues) en grille, chacun avec son stock et
son bouton « Déposer », sous le panneau et le plan.

## Fichiers

- `MuseumPage.tsx` : l'onglet (onglets de vue ; salle : sa disposition sur ordinateur ou
  téléphone, la plaque de l'objet de devant et les boutons de rotation).
- `useMuseumPage.ts` : l'état commun aux deux vues (pages, leurs objets par ordre alphabétique,
  page et alcôve affichées, objets
  exposés, dépôt avec confirmation du dernier exemplaire) et la vue choisie (`useMuseumView`).
- `MuseumShowcase.tsx` : la vitrine.
- `DepositButton.tsx` : le bouton « Déposer » de la plaque et des cases de la vitrine.
- `MuseumNavBar.tsx` : bouton du plan (ouvert en dessous) et flèches des alcôves, hors de la salle
  (téléphone, vitrine).
- `MuseumSign.tsx` : le panneau, au mur ou en bandeau (`docked`) (titre, flèches entre les pages,
  objets exposés de la page, barre d'avancée de toute la page, bonus), le plan du Musée (liste des
  pages, avancée et bonus de chacune) et les boutons de laiton.
- `FloorSigns.tsx` : les panneaux de bois plantés au premier plan, dessinés dans la salle (pancarte
  du plan, flèches côte à côte vers l'alcôve voisine) et leurs boutons posés par-dessus.
- `roomSigns.ts` : forme des panneaux (planches en épaisseur vers le point de fuite, zones
  cliquables), selon la disposition de la salle (pur, testé).
- `MuseumScene.tsx` : la salle dessinée, un SVG sur toute la largeur de la colonne dont la hauteur
  suit la place restante dans la fenêtre (le sol remonte et le mur rétrécit, sans défiler) ; les
  boutons posés sur les piédestaux et ce qui s'y accroche (tailles en `cqw`, pour suivre la salle) ;
  `compact` : salle basse, bords du décor coupés, rien par-dessus.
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
