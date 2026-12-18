# Souterrains

Onglet « Souterrains » : l'unique galerie, sur toute la largeur. On y envoie de 1 à 3 Pokémon du
type exigé (Sol) pour une durée choisie ; ils descendent de palier en palier (une zone par palier) et chacun
donne un coup de pioche par `digMinutes`, qui ne tire que dans la table de la zone où il est.
Rappelés avant la fin, ils rentrent sans rien, sauf si un talent de l'équipe garde la fouille
(Roc Solide). Des talents de Pokémon Sol changent la cadence de chacun et la vitesse de descente de
l'équipe (`digBonuses`) : figés au départ par le serveur, ils arrivent avec la fouille
(`dig.bonuses`). Les zones sont rangées par palier ; chaque palier a plusieurs zones (palier 1 :
Galeries ou Grotte Cristalline ; palier 2 : Profondeurs, Cavernes Oubliées ou Laboratoire de Charon,
ouvert par la quête des appareils de Motisma ; palier 3 : Cœur de la Terre, Faille Magmatique ou
Strates Originelles, ouvertes par la quête des Plaques d'Arceus, ou Atelier Plasma, ouvert par
celle des Modules de Genesect) et en fait choisir une
au départ, en la touchant dans l'arbre des zones de la fenêtre : c'est le parcours de la fouille
(`dig.route`, `digRoute`). Le résultat est calculé par le serveur à la réclamation (graine du
départ) ; le jeu n'en montre qu'un aperçu.

## Fichiers

- `UndergroundPage.tsx` : l'onglet (la fouille en cours et la zone où creusent les Pokémon, rappel,
  réclamation).
- `DigDialog.tsx` : fenêtre de départ, partagée avec le widget (`buildings/UndergroundTile.tsx`) :
  bouton « Envoyer creuser » sur toute la largeur, collé en haut quand la fenêtre défile, choix des Pokémon (`TeamPicker` limité au type exigé,
  `onlyTypes`), parcours et durée
  (`DigShaft`, le dernier parcours retenu sur l'appareil pour ses zones encore ouvertes, la
  dernière durée aussi), coups de pioche par étape (`zoneDigCounts`) et chance par objet
  (`digPreview`, 0 % tant qu'aucun Pokémon n'est choisi), avec les bonus des talents de l'équipe
  choisie (`digBonuses`) : zones avancées par la descente, cadence de chacun, dite en tête de la
  fenêtre (`cadenceText` : « un coup de pioche toutes les 45 min 7 s pour… »). La durée retenue est
  l'arrêt de l'ascenseur le plus proche de celle voulue (`digStops`, `nearestStop`) : elle suit la
  cadence de l'équipe choisie.
  Mémorisée (`memo`) : l'onglet qui l'ouvre se redessine à chaque seconde.
- `DigShaft.tsx` : le choix de la fenêtre, à la verticale. Une bande par étape (`trackCells` de
  `TierBar.tsx`) sur son décor, placée par `bandBoxes` : de même hauteur sur grand écran (ajustée
  pour que la fenêtre tienne dans l'écran sans défiler, `useFittedBand`), les zones d'un palier
  côte à côte ; sur téléphone (`useNarrow` de `lib/narrow.ts`, sous `sm`), les zones empilées, une par ligne, et la
  bande à leur hauteur. Une zone fermée est désactivée avec sa condition. Un tunnel SVG
  (`tunnelPaths`) relie la zone choisie de chaque palier depuis l'entrée, en S côte à côte, le long
  du bord gauche sur téléphone (plein jusqu'à la fin de la fouille, en pointillés au-delà). À
  droite, l'ascenseur : la cage est le curseur vertical de la durée (glisser, toucher, ↓/↑ = un
  coup de pioche, Page ↓/↑ = premier coup de pioche de l'étape suivante ou précédente, Début/Fin),
  arrêtée seulement là où tombe un coup de pioche de l'équipe (`stops`, de `digStops` : la descente
  place les étapes, la cadence les arrêts ; le premier arrêt est le premier coup de pioche du plus
  rapide, avant 1 h s'il le faut, `minDigMinutes`), avec deux boutons d'un coup de pioche
  et ses graduations (`shaftTicks`) ; aminci sur téléphone (boutons dans sa tête, sans
  graduations). Profondeur ↔ durée par étape (`depthOf`, `scaleAt`), les bandes pouvant différer.
  En face de chaque bande, la carte de ses trouvailles (sous l'arbre sur téléphone).
- `TierBar.tsx` : la barre des souterrains, une case par étape du parcours sur le décor de sa zone
  (les autres zones d'un palier ont leur décor teinté), son nom dedans. `DigProgress` y place les
  Pokémon d'une fouille en cours, le chemin parcouru et la fin de la fouille. Ses cases
  (`trackCells`) et décors servent aussi à `DigShaft`.
- `Diggers.tsx` : les Pokémon d'une fouille, tournés vers la droite et au pas pendant la fouille
  (animation `trail-walker` des expéditions), dans la barre et dans le widget.
- `zoneScenes.ts` : décors en pixel art des zones (galerie de mine, caverne à cristaux, lave),
  SVG en ligne choisis par profondeur ; le dernier sert aussi aux zones au-delà.
- `durationScale.ts` : échelle de la barre et de la cage de l'ascenseur (zones de
  `undergroundZones` de même taille, durée en ligne droite dans chacune, ramenée à l'arrêt
  le plus proche), touches de la cage et graduations (entrées d'étape, puis arrêts qui ont la
  place), avec son test.
- `useUndergroundState.ts` : état commun à l'onglet et au widget (la fouille, ses Pokémon,
  réclamation et son résultat `found`, fenêtre de départ). `claimNow` lit les Pokémon de la
  fouille avant de la réclamer, pour les montrer au retour.
- `DigReveal.tsx` : fenêtre du retour d'une fouille (`ResultFrame`), la même à la réclamation
  depuis l'onglet ou le widget et au rappel d'une fouille gardée : les Pokémon qui remontent, les
  trouvailles une à une, « Renvoyer creuser » et « Continuer ». « Renvoyer creuser » relance
  aussitôt la fouille à l'identique (mêmes Pokémon, même durée, même parcours : `relaunch`, lu
  avec la fouille avant sa réclamation par `returnOf`), sans repasser par la fenêtre de départ.
- `ItemChip.tsx` : pastille d'un objet (icône, nom, chance ou quantité possédée).

## Données

`useUnderground` (`/api/underground` : paliers ouverts, fouille en cours ou `null`), `usePokemon`,
`useNow`.

## Actions

- `startDig` → `POST /api/underground` ; `recallDig` → `DELETE /api/underground/:id` (avec
  ce que la fouille a trouvé si elle est gardée, montré dans la même fenêtre qu'une réclamation) ;
  `claimDigs` → `POST /api/underground/claim` (la fouille terminée).
