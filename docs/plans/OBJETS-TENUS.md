# Objets tenus : récapitulatif depuis PokeAPI

Liste des objets qu’un Pokémon peut tenir **avec un effet**, rangés par catégorie, pour choisir ceux à ajouter à Dexpedition. Données : CSV de PokeAPI (`data/v2/csv`, branche `master`), extraits le 26 novembre 2026 ; noms français officiels, texte officiel français le plus récent (anglais à défaut ; les quelques effets marqués * sont réécrits, le texte officiel n’en parlant pas), génération d’apparition.

**Méthode.** PokeAPI ne pose son drapeau « tenable » (`holdable`) que sur des objets de la 2e à la 4e génération. La liste combine donc ce drapeau et les catégories d’objets faits pour être tenus (objets tenus, Choix, plaques, joyaux, Méga-Gemmes, cristaux Z, ROM, baies…), puis répartit les objets à la main. Ce qui se tient sans rien faire (soins, Balls…) est à l’annexe A.

**Dans le jeu** : ✅ = un objet de même identifiant existe dans `content/game-content.json` (instantané du contenu, pas forcément l’état de la base). Son effet dans Dexpedition peut différer : Pierre Stase et Nœud Destin servent à la pension, les objets d’évolution s’utilisent.

## Vue d’ensemble

| Catégorie                                                        | Objets  | Déjà dans le jeu |
| ---------------------------------------------------------------- | ------- | ---------------- |
| Puissance des attaques                                           | 7       | 0                |
| Objets Choix                                                     | 3       | 0                |
| Précision, coups critiques, peur et vitesse                      | 9       | 3                |
| Survie et défense                                                | 6       | 0                |
| Protection contre des effets                                     | 8       | 0                |
| Soin au fil du combat                                            | 4       | 0                |
| Herbes (usage unique)                                            | 4       | 0                |
| Déclencheurs : bonus quand une condition est remplie             | 14      | 0                |
| Changement forcé                                                 | 3       | 0                |
| Prolongation de la météo, des écrans, des terrains et des pièges | 8       | 0                |
| Objets à inconvénient                                            | 8       | 0                |
| Objets de type (+20 %)                                           | 23      | 1                |
| Plaques                                                          | 19      | 0                |
| Joyaux (+30 %, usage unique)                                     | 18      | 0                |
| Expérience, bonheur, argent, rencontres                          | 8       | 0                |
| Élevage                                                          | 2       | 2                |
| Entraînement des EV                                              | 7       | 0                |
| Méga-Gemmes                                                      | 92      | 62               |
| Cristaux Z                                                       | 29      | 0                |
| ROM (Silvallié)                                                  | 17      | 0                |
| Objets de forme des légendaires                                  | 18      | 5                |
| Bonus d’une espèce                                               | 9       | 2                |
| Évolution par objet tenu                                         | 24      | 24               |
| Soin et statut                                                   | 10      | 1                |
| Soin qui peut rendre confus                                      | 5       | 0                |
| Baies « en cas de besoin » (à 1/4 des PV)                        | 9       | 0                |
| Baies de résistance à un type                                    | 18      | 0                |
| Riposte et défense                                               | 5       | 0                |
| Foulards de concours                                             | 5       | 0                |
| **Total** (un objet peut être dans deux sections)                | **392** | **100**          |

## 1. Objets de combat

### Puissance des attaques (7)

| Objet          | Identifiant      | Gén. | Effet                                                                                                                                                    | Dans le jeu |
| -------------- | ---------------- | ---- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| Bandeau Muscle | `muscle-band`    | 4    | Objet à tenir. Un bandeau qui augmente légèrement la puissance des capacités physiques.                                                                  |             |
| Lunettes Sages | `wise-glasses`   | 4    | Objet à tenir. Une paire de lunettes épaisses qui augmente légèrement la puissance des capacités spéciales.                                              |             |
| Ceinture Pro   | `expert-belt`    | 4    | Objet à tenir. Une ceinture usée qui augmente légèrement la puissance des capacités super efficaces.                                                     |             |
| Orbe Vie       | `life-orb`       | 4    | Objet à tenir. Augmente la puissance des capacités, mais fait perdre des PV au porteur à chaque fois qu’il attaque.                                      |             |
| Métronome      | `metronome`      | 4    | Objet à tenir. Amplifie une capacité utilisée à répétition. L’effet s’annule si une autre capacité est utilisée.                                         |             |
| Gant de Boxe   | `punching-glove` | 9    | Objet à tenir. Ce gant protecteur augmente la puissance des capacités coups de poing du porteur et lui évite d’entrer en contact direct avec sa cible.   |             |
| Dé Pipé        | `loaded-dice`    | 9    | Objet à tenir. Ce dé ne tire que des bons numéros et permet d’asséner de nombreux coups lorsqu’une capacité pouvant frapper plusieurs fois est utilisée. |             |

### Objets Choix (3)

+50 % sur une statistique, mais le Pokémon est bloqué sur sa première attaque.

| Objet          | Identifiant    | Gén. | Effet                                                                                          | Dans le jeu |
| -------------- | -------------- | ---- | ---------------------------------------------------------------------------------------------- | ----------- |
| Bandeau Choix  | `choice-band`  | 3    | Objet à tenir. Ce bandeau augmente l’Attaque, mais ne permet d’utiliser qu’une seule capacité. |             |
| Mouchoir Choix | `choice-scarf` | 4    | Objet à tenir. Augmente la Vitesse, mais ne permet d’utiliser qu’une seule capacité.           |             |
| Lunettes Choix | `choice-specs` | 4    | Objet à tenir. Augmente l’Attaque Spéciale, mais ne permet d’utiliser qu’une seule capacité.   |             |

### Précision, coups critiques, peur et vitesse (9)

| Objet         | Identifiant     | Gén. | Effet                                                                                                       | Dans le jeu |
| ------------- | --------------- | ---- | ----------------------------------------------------------------------------------------------------------- | ----------- |
| Lentilscope   | `scope-lens`    | 2    | Objet à tenir. Une lentille qui augmente le taux de critiques du porteur.                                   |             |
| Griffe Rasoir | `razor-claw`    | 4    | Objet à tenir. Une griffe crochue et pointue augmentant le taux de critiques.                               | ✅          |
| Loupe         | `wide-lens`     | 4    | Objet à tenir. Une loupe qui augmente légèrement la Précision des capacités.                                |             |
| Lentille Zoom | `zoom-lens`     | 4    | Objet à tenir. Augmente la précision des capacités du porteur s’il attaque après l’ennemi.                  |             |
| Roche Royale  | `kings-rock`    | 2    | Objet à tenir. Peut apeurer l’ennemi lorsque le porteur lui inflige des dégâts.                             | ✅          |
| Croc Rasoir   | `razor-fang`    | 4    | Objet à tenir. Un croc pointu et aiguisé pouvant apeurer l’ennemi quand le porteur lui inflige des dégâts.  | ✅          |
| Vive Griffe   | `quick-claw`    | 2    | Objet à tenir. Une griffe légère mais tranchante qui permet parfois de lancer une capacité plus rapidement. |             |
| Poudre Claire | `bright-powder` | 2    | Objet à tenir. La lumière émise par cette poudre brillante trouble l’ennemi et baisse sa Précision.         |             |
| Encens Doux   | `lax-incense`   | 3    | Objet à tenir. Le parfum trompeur de cet encens baisse la précision des capacités de l’ennemi.              |             |

### Survie et défense (6)

| Objet           | Identifiant    | Gén. | Effet                                                                                                                                | Dans le jeu |
| --------------- | -------------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------ | ----------- |
| Bandeau         | `focus-band`   | 2    | Objet à tenir pouvant parfois empêcher d’être mis K.O., ne laissant qu’un seul PV.                                                   |             |
| Ceinture Force  | `focus-sash`   | 4    | Objet à tenir. S’il a encore tous ses PV, le porteur pourra éviter d’être mis K.O. en un coup. Il ne conservera alors qu’un seul PV. |             |
| Évoluroc        | `eviolite`     | 5    | Objet à tenir. Un étrange concentré d’évolution qui augmente la Défense et la Défense Spéciale d’un Pokémon pouvant évoluer.         |             |
| Veste de Combat | `assault-vest` | 6    | Objet à tenir. Une veste augmentant la Défense Spéciale, mais empêchant d’utiliser des capacités de statut.                          |             |
| Casque Brut     | `rocky-helmet` | 5    | Objet à tenir. Il inflige des dégâts aux adversaires qui touchent directement le porteur avec une attaque.                           |             |
| Ballon          | `air-balloon`  | 5    | Objet à tenir. Il permet au porteur de flotter dans les airs et éclate quand le porteur est touché par une attaque.                  |             |

### Protection contre des effets (8)

| Objet            | Identifiant        | Gén. | Effet                                                                                                                                               | Dans le jeu |
| ---------------- | ------------------ | ---- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| Pare-Effet       | `protective-pads`  | 7    | Objet à tenir. Il annule les effets subis par le porteur quand il utilise une attaque directe sur un autre Pokémon.                                 |             |
| Lunettes Filtre  | `safety-goggles`   | 6    | Objet à tenir. Protège le Pokémon des dégâts des tempêtes de sable et des effets des capacités qui libèrent de la poudre et des spores.             |             |
| Grosses Bottes   | `heavy-duty-boots` | 8    | Objet à tenir. Le porteur ne subit plus les effets des pièges ou autres entraves posés sur le terrain.                                              |             |
| Parapluie Solide | `utility-umbrella` | 8    | Objet à tenir. Il protège le porteur des effets de la pluie et des rayons du soleil.                                                                |             |
| Cape Obscure     | `covert-cloak`     | 9    | Objet à tenir. Une cape à capuchon qui dissimule le porteur aux yeux de ses adversaires et le protège des effets additionnels des capacités.        |             |
| Talisman Sain    | `clear-amulet`     | 9    | Objet à tenir. Un talisman translucide et brillant qui empêche les stats du Pokémon de baisser à cause du talent ou d’une capacité de l’adversaire. |             |
| Garde-Talent     | `ability-shield`   | 9    | Objet à tenir. Un bouclier à l’aspect unique et mignon. Il empêche l’adversaire de changer le talent du porteur.                                    |             |
| Carapace Mue     | `shed-shell`       | 4    | Objet à tenir. Une carapace dure qui permet au porteur de se retirer du combat à tous les coups.                                                    |             |

### Soin au fil du combat (4)

| Objet         | Identifiant    | Gén. | Effet                                                                                                              | Dans le jeu |
| ------------- | -------------- | ---- | ------------------------------------------------------------------------------------------------------------------ | ----------- |
| Restes        | `leftovers`    | 2    | Objet à tenir. Permet de restaurer graduellement les PV du porteur.                                                |             |
| Boue Noire    | `black-sludge` | 4    | Objet à tenir. Restaure peu à peu les PV des Pokémon de type Poison. Inflige des dégâts à tous les autres types.   |             |
| Grelot Coque  | `shell-bell`   | 3    | Objet à tenir. Restaure un peu les PV du porteur chaque fois qu’il inflige des dégâts.                             |             |
| Grosse Racine | `big-root`     | 4    | Objet à tenir. Permet au porteur de récupérer davantage de PV quand il utilise des capacités qui absorbent les PV. |             |

### Herbes (usage unique) (4)

| Objet            | Identifiant   | Gén. | Effet                                                                                                                                      | Dans le jeu |
| ---------------- | ------------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------------ | ----------- |
| Herbe Blanche    | `white-herb`  | 3    | Objet à tenir. Restaure les stats qui ont subi une baisse. Ne peut être utilisé qu’une fois.                                               |             |
| Herbe Mental     | `mental-herb` | 3    | Objet à tenir. Permet au Pokémon de choisir sa capacité normalement lorsque la sélection a été limitée. Ne peut être utilisé qu’une fois.  |             |
| Herbe Pouvoir    | `power-herb`  | 4    | Objet à tenir et à usage unique. Permet d’utiliser immédiatement une capacité qui devrait se charger au premier tour.                      |             |
| Feuille Copieuse | `mirror-herb` | 9    | Objet à tenir. Lorsqu’un adversaire bénéficie d’une augmentation de stats, permet une fois seulement au porteur d’en bénéficier également. |             |

### Déclencheurs : bonus quand une condition est remplie (14)

Presque tous consommés à l’usage.

| Objet            | Identifiant       | Gén. | Effet                                                                                                                                                                 | Dans le jeu |
| ---------------- | ----------------- | ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| Vulné-Assurance  | `weakness-policy` | 6    | Objet à tenir. Augmente l’Attaque et l’Attaque Spéciale du Pokémon pendant un certain temps lorsqu’il est touché par une capacité d’un type auquel il est vulnérable. |             |
| Assurance Échec  | `blunder-policy`  | 8    | Objet à tenir. Si une capacité échoue à cause de son manque de Précision, la Vitesse du lanceur augmente beaucoup.                                                    |             |
| Bulbe            | `absorb-bulb`     | 5    | Objet à tenir. Un bulbe jetable qui augmente l’Attaque Spéciale du porteur lorsqu’il subit des dégâts à cause d’une capacité de type Eau.                             |             |
| Pile             | `cell-battery`    | 5    | Objet à tenir. Une pile jetable qui augmente l’Attaque du porteur lorsqu’il subit des dégâts à cause d’une capacité de type Électrik.                                 |             |
| Lichen Lumineux  | `luminous-moss`   | 6    | Objet à tenir. Du lichen à usage unique qui augmente la Défense Spéciale du porteur lorsqu’il subit des dégâts à cause d’une capacité de type Eau.                    |             |
| Boule de Neige   | `snowball`        | 6    | Objet à tenir. Une boule de neige à usage unique qui augmente l’Attaque du porteur lorsqu’il subit des dégâts à cause d’une capacité de type Glace.                   |             |
| Orbe Frousse     | `adrenaline-orb`  | 7    | Objet à tenir. Si le porteur est touché par le talent Intimidation, sa Vitesse augmente.                                                                              |             |
| Graine Électrik  | `electric-seed`   | 7    | Objet à tenir. Lorsqu’un champ électrifié est actif, la graine est consommée pour augmenter la Défense du porteur.                                                    |             |
| Graine Psychique | `psychic-seed`    | 7    | Objet à tenir. Lorsqu’un champ psychique est actif, la graine est consommée pour augmenter la Défense Spéciale du porteur.                                            |             |
| Graine Brume     | `misty-seed`      | 7    | Objet à tenir. Lorsqu’un champ brumeux est actif, la graine est consommée pour augmenter la Défense Spéciale du porteur.                                              |             |
| Graine Herbe     | `grassy-seed`     | 7    | Objet à tenir. Lorsqu’un champ herbu est actif, la graine est consommée pour augmenter la Défense du porteur.                                                         |             |
| Spray Gorge      | `throat-spray`    | 8    | Augmente l’Attaque Spéciale du porteur lorsqu’il utilise une capacité basée sur le son.                                                                               |             |
| Énergie Booster  | `booster-energy`  | 9    | Objet à tenir. Une capsule contenant un concentré d’énergie qui renforce le Pokémon qui la porte, si celui-ci possède le talent approprié.                            |             |
| Chariot Distordu | `room-service`    | 8    | Objet à tenir. Lorsqu’une distorsion est active, l’objet est consommé pour baisser la Vitesse du porteur.                                                             |             |

### Changement forcé (3)

| Objet        | Identifiant    | Gén. | Effet                                                                                                                                                             | Dans le jeu |
| ------------ | -------------- | ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| Carton Rouge | `red-card`     | 5    | Objet à tenir. Une carte au pouvoir mystérieux qui permet d’éjecter un Pokémon du combat si ce dernier inflige des dégâts au porteur avec une capacité offensive. |             |
| Bouton Fuite | `eject-button` | 5    | Objet à tenir. Permet au porteur de quitter le combat s’il subit des dégâts d’une capacité offensive.                                                             |             |
| Sac Fuite    | `eject-pack`   | 8    | Objet à tenir. Si le porteur subit une baisse de stats, il revient vers son Dresseur et change de place avec un coéquipier.                                       |             |

### Prolongation de la météo, des écrans, des terrains et des pièges (8)

| Objet          | Identifiant        | Gén. | Effet                                                                                                                   | Dans le jeu |
| -------------- | ------------------ | ---- | ----------------------------------------------------------------------------------------------------------------------- | ----------- |
| Lumargile      | `light-clay`       | 4    | Objet à tenir. Il prolonge la durée des capacités telles que Mur Lumière et Protection lancées par le porteur.          |             |
| Roche Glace    | `icy-rock`         | 4    | Objet à tenir. Il prolonge la durée de la neige quand elle est déclenchée par le porteur.                               |             |
| Roche Lisse    | `smooth-rock`      | 4    | Objet à tenir. Prolonge la durée d’une tempête de sable quand elle est déclenchée par le porteur.                       |             |
| Roche Chaude   | `heat-rock`        | 4    | Objet à tenir. Prolonge la durée du temps ensoleillé quand il est déclenché par le porteur.                             |             |
| Roche Humide   | `damp-rock`        | 4    | Objet à tenir. Prolonge la durée de la pluie quand elle est déclenchée par le porteur.                                  |             |
| Champ’Duit     | `terrain-extender` | 7    | Objet à tenir. Il prolonge la durée des champs que le Pokémon peut créer sur le terrain avec une capacité ou un talent. |             |
| Accro Griffe   | `grip-claw`        | 4    | Objet à tenir. Prolonge la durée des attaques à tours multiples telles que Ligotage et Étreinte.                        |             |
| Bande Étreinte | `binding-band`     | 5    | Objet à tenir. Il augmente la puissance des capacités immobilisantes telles que Ligotage ou Étreinte.                   |             |

### Objets à inconvénient (8)

Pénalisent le porteur : utiles avec un talent (Pied Véloce, Cran, Soin Poison…) ou à refiler à l’adversaire (Tour de Magie, Passe-Passe).

| Objet         | Identifiant    | Gén. | Effet                                                                                                                               | Dans le jeu |
| ------------- | -------------- | ---- | ----------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| Orbe Toxique  | `toxic-orb`    | 4    | Objet à tenir. Un orbe bizarre qui empoisonne gravement son porteur durant le combat.                                               |             |
| Orbe Flamme   | `flame-orb`    | 4    | Objet à tenir. Un orbe bizarre qui brûle son porteur durant le combat.                                                              |             |
| Balle Fer     | `iron-ball`    | 4    | Objet à tenir. Réduit la Vitesse. Rend les porteurs de type Vol, ainsi que ceux en lévitation, sensibles aux capacités de type Sol. |             |
| Ralentiqueue  | `lagging-tail` | 4    | Objet à tenir. Une queue extrêmement lourde qui ralentit le porteur.                                                                |             |
| Encens Plein  | `full-incense` | 4    | Objet à tenir. Un encens au parfum curieux qui fait enfler son porteur et le fait se déplacer lentement.                            |             |
| Piquants      | `sticky-barb`  | 4    | Objet à tenir. Blesse le porteur à chaque tour. Peut s’accrocher à un Pokémon qui inflige une attaque directe au porteur.           |             |
| Point de Mire | `ring-target`  | 5    | Objet à tenir. Rend le porteur sensible aux capacités auxquelles il devrait être immunisé en raison de son type.                    |             |
| Pierrallégée  | `float-stone`  | 5    | Objet à tenir. Une pierre très légère qui réduit le poids du Pokémon qui la tient.                                                  |             |

## 2. Bonus de type

### Objets de type (+20 %) (23)

Le Peau Métal sert aussi à faire évoluer (section 5). Les encens servent aussi à la reproduction des bébés (section 3).

| Objet           | Identifiant      | Gén. | Effet                                                                                                                                     | Dans le jeu |
| --------------- | ---------------- | ---- | ----------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| Poudre Argentée | `silver-powder`  | 2    | Objet à tenir. De la poudre d’argent brillante qui augmente la puissance des capacités de type Insecte.                                   |             |
| Peau Métal      | `metal-coat`     | 2    | Objet à tenir. Une pellicule métallique spéciale qui augmente la puissance des capacités de type Acier.                                   | ✅          |
| Sable Doux      | `soft-sand`      | 2    | Objet à tenir. Du sable fin et soyeux qui augmente la puissance des capacités de type Sol.                                                |             |
| Pierre Dure     | `hard-stone`     | 2    | Objet à tenir. Une pierre incassable qui augmente la puissance des capacités de type Roche.                                               |             |
| Graine Miracle  | `miracle-seed`   | 2    | Objet à tenir. Une graine remplie de vie qui augmente la puissance des capacités de type Plante.                                          |             |
| Lunettes Noires | `black-glasses`  | 2    | Objet à tenir. Une paire de lunettes à l’aspect louche qui augmente la puissance des capacités de type Ténèbres.                          |             |
| Ceinture Noire  | `black-belt`     | 2    | Objet à tenir. Une ceinture d’art martial qui augmente la puissance des capacités de type Combat.                                         |             |
| Aimant          | `magnet`         | 2    | Objet à tenir. Un aimant puissant qui augmente la puissance des capacités de type Électrik.                                               |             |
| Eau Mystique    | `mystic-water`   | 2    | Objet à tenir. Une gemme en forme de goutte d’eau qui augmente la puissance des capacités de type Eau.                                    |             |
| Bec Pointu      | `sharp-beak`     | 2    | Objet à tenir. Un bec long et pointu qui augmente la puissance des capacités de type Vol.                                                 |             |
| Pic Venin       | `poison-barb`    | 2    | Objet à tenir. Un petit pic empoisonné qui augmente la puissance des capacités de type Poison.                                            |             |
| Glace Éternelle | `never-melt-ice` | 2    | Objet à tenir. Un morceau de glace qui réfléchit la chaleur et augmente la puissance des capacités de type Glace.                         |             |
| Rune Sort       | `spell-tag`      | 2    | Objet à tenir. Un talisman sinistre et étrange qui augmente la puissance des capacités de type Spectre.                                   |             |
| Cuillère Tordue | `twisted-spoon`  | 2    | Objet à tenir. Une cuillère contenant un pouvoir télékinétique qui augmente la puissance des capacités de type Psy.                       |             |
| Charbon         | `charcoal`       | 2    | Objet à tenir. Un combustible qui augmente la puissance des capacités de type Feu.                                                        |             |
| Croc Dragon     | `dragon-fang`    | 2    | Objet à tenir. Un croc dur et pointu qui augmente la puissance des capacités de type Dragon.                                              |             |
| Mouchoir Soie   | `silk-scarf`     | 2    | Objet à tenir. Un mouchoir somptueux qui augmente la puissance des capacités de type Normal.                                              |             |
| Encens Mer      | `sea-incense`    | 3    | Objet à tenir. Un encens au parfum curieux augmentant la puissance des capacités de type Eau.                                             |             |
| Encens Bizarre  | `odd-incense`    | 4    | Objet à tenir. Un encens au parfum curieux augmentant la puissance des capacités de type Psy.                                             |             |
| Encens Roc      | `rock-incense`   | 4    | Objet à tenir. Un encens au parfum curieux augmentant la puissance des capacités de type Roche.                                           |             |
| Encens Vague    | `wave-incense`   | 4    | Objet à tenir. Un encens au parfum curieux augmentant la puissance des capacités de type Eau.                                             |             |
| Encens Fleur    | `rose-incense`   | 4    | Objet à tenir. Un encens au parfum curieux augmentant la puissance des capacités de type Plante.                                          |             |
| Plume Enchantée | `fairy-feather`  | 9    | Objet à tenir. Cette plume augmente la puissance des capacités de type Fée. Elle brille d’une pâle lueur lorsqu’on l’expose à la lumière. |             |

### Plaques (19)

+20 % sur un type ; tenue par Arceus, elle change aussi son type (Multitype). Plaques Renouveau et Légende : Légendes Pokémon : Arceus.

| Objet            | Identifiant    | Gén. | Effet                                                                                         | Dans le jeu |
| ---------------- | -------------- | ---- | --------------------------------------------------------------------------------------------- | ----------- |
| Plaque Flamme    | `flame-plate`  | 4    | Objet à tenir. Une tablette en pierre augmentant la puissance des capacités de type Feu.      |             |
| Plaque Hydro     | `splash-plate` | 4    | Objet à tenir. Une tablette en pierre augmentant la puissance des capacités de type Eau.      |             |
| Plaque Volt      | `zap-plate`    | 4    | Objet à tenir. Une tablette en pierre augmentant la puissance des capacités de type Électrik. |             |
| Plaque Herbe     | `meadow-plate` | 4    | Objet à tenir. Une tablette en pierre augmentant la puissance des capacités de type Plante.   |             |
| Plaque Glace     | `icicle-plate` | 4    | Objet à tenir. Une tablette en pierre augmentant la puissance des capacités de type Glace.    |             |
| Plaque Poing     | `fist-plate`   | 4    | Objet à tenir. Une tablette en pierre augmentant la puissance des capacités de type Combat.   |             |
| Plaque Toxicité  | `toxic-plate`  | 4    | Objet à tenir. Une tablette en pierre augmentant la puissance des capacités de type Poison.   |             |
| Plaque Terre     | `earth-plate`  | 4    | Objet à tenir. Une tablette en pierre augmentant la puissance des capacités de type Sol.      |             |
| Plaque Ciel      | `sky-plate`    | 4    | Objet à tenir. Une tablette en pierre augmentant la puissance des capacités de type Vol.      |             |
| Plaque Esprit    | `mind-plate`   | 4    | Objet à tenir. Une tablette en pierre augmentant la puissance des capacités de type Psy.      |             |
| Plaque Insecte   | `insect-plate` | 4    | Objet à tenir. Une tablette en pierre augmentant la puissance des capacités de type Insecte.  |             |
| Plaque Roc       | `stone-plate`  | 4    | Objet à tenir. Une tablette en pierre augmentant la puissance des capacités de type Roche.    |             |
| Plaque Fantôme   | `spooky-plate` | 4    | Objet à tenir. Une tablette en pierre augmentant la puissance des capacités de type Spectre.  |             |
| Plaque Draco     | `draco-plate`  | 4    | Objet à tenir. Une tablette en pierre augmentant la puissance des capacités de type Dragon.   |             |
| Plaque Ombre     | `dread-plate`  | 4    | Objet à tenir. Une tablette en pierre augmentant la puissance des capacités de type Ténèbres. |             |
| Plaque Fer       | `iron-plate`   | 4    | Objet à tenir. Une tablette en pierre augmentant la puissance des capacités de type Acier.    |             |
| Plaque Pixie     | `pixie-plate`  | 6    | Objet à tenir. Une tablette en pierre augmentant la puissance des capacités de type Fée.      |             |
| Plaque Renouveau | `blank-plate`  | 8    | * Légendes Arceus : Plaque de type Normal (+20 % sur les attaques Normal).                    |             |
| Plaque Légende   | `legend-plate` | 8    | * Légendes Arceus : Arceus prend le type le plus efficace contre l’adversaire (Jugement).     |             |

### Joyaux (+30 %, usage unique) (18)

Depuis la 6e génération, seul le Joyau Normal se trouve dans les jeux.

| Objet          | Identifiant    | Gén. | Effet                                                                                    | Dans le jeu |
| -------------- | -------------- | ---- | ---------------------------------------------------------------------------------------- | ----------- |
| Joyau Feu      | `fire-gem`     | 5    | Objet à tenir. Un joyau augmentant une fois la puissance des capacités de type Feu.      |             |
| Joyau Eau      | `water-gem`    | 5    | Objet à tenir. Un joyau augmentant une fois la puissance des capacités de type Eau.      |             |
| Joyau Électrik | `electric-gem` | 5    | Objet à tenir. Un joyau augmentant une fois la puissance des capacités de type Électrik. |             |
| Joyau Plante   | `grass-gem`    | 5    | Objet à tenir. Un joyau augmentant une fois la puissance des capacités de type Plante.   |             |
| Joyau Glace    | `ice-gem`      | 5    | Objet à tenir. Un joyau augmentant une fois la puissance des capacités de type Glace.    |             |
| Joyau Combat   | `fighting-gem` | 5    | Objet à tenir. Un joyau augmentant une fois la puissance des capacités de type Combat.   |             |
| Joyau Poison   | `poison-gem`   | 5    | Objet à tenir. Un joyau augmentant une fois la puissance des capacités de type Poison.   |             |
| Joyau Sol      | `ground-gem`   | 5    | Objet à tenir. Un joyau augmentant une fois la puissance des capacités de type Sol.      |             |
| Joyau Vol      | `flying-gem`   | 5    | Objet à tenir. Un joyau augmentant une fois la puissance des capacités de type Vol.      |             |
| Joyau Psy      | `psychic-gem`  | 5    | Objet à tenir. Un joyau augmentant une fois la puissance des capacités de type Psy.      |             |
| Joyau Insecte  | `bug-gem`      | 5    | Objet à tenir. Un joyau augmentant une fois la puissance des capacités de type Insecte.  |             |
| Joyau Roche    | `rock-gem`     | 5    | Objet à tenir. Un joyau augmentant une fois la puissance des capacités de type Roche.    |             |
| Joyau Spectre  | `ghost-gem`    | 5    | Objet à tenir. Un joyau augmentant une fois la puissance des capacités de type Spectre.  |             |
| Joyau Ténèbres | `dark-gem`     | 5    | Objet à tenir. Un joyau augmentant une fois la puissance des capacités de type Ténèbres. |             |
| Joyau Acier    | `steel-gem`    | 5    | Objet à tenir. Un joyau augmentant une fois la puissance des capacités de type Acier.    |             |
| Joyau Dragon   | `dragon-gem`   | 5    | Objet à tenir. Un joyau augmentant une fois la puissance des capacités de type Dragon.   |             |
| Joyau Normal   | `normal-gem`   | 5    | Objet à tenir. Un joyau augmentant une fois la puissance des capacités de type Normal.   |             |
| Joyau Fée      | `fairy-gem`    | 6    | Objet à tenir. Un joyau augmentant une fois la puissance des capacités de type Fée.      |             |

## 3. Hors combat : progression, économie, élevage

### Expérience, bonheur, argent, rencontres (8)

| Objet           | Identifiant    | Gén. | Effet                                                                                                  | Dans le jeu |
| --------------- | -------------- | ---- | ------------------------------------------------------------------------------------------------------ | ----------- |
| Multi Exp       | `exp-share`    | 1    | Objet à activer. Il permet de faire gagner des Points d’Expérience à tous les Pokémon de l’équipe.     |             |
| Œuf Chance      | `lucky-egg`    | 2    | Objet à tenir. Un œuf rempli de joie qui augmente le nombre de Points d’Expérience gagnés au combat.   |             |
| Grelot Zen      | `soothe-bell`  | 3    | Objet à tenir. Un grelot dont le carillon calme le porteur et favorise l’amitié.                       |             |
| Pièce Rune      | `amulet-coin`  | 2    | Objet à tenir. Double l’argent gagné si le porteur se joint au combat.                                 |             |
| Encens Veine    | `luck-incense` | 4    | Objet à tenir. Double l’argent gagné si le porteur se joint au combat.                                 |             |
| Rune Purifiante | `cleanse-tag`  | 2    | Objet à tenir. Aide à repousser les Pokémon sauvages si le porteur est le premier Pokémon de l’équipe. |             |
| Encens Pur      | `pure-incense` | 4    | Objet à tenir. Aide à repousser les Pokémon sauvages si le porteur est le premier Pokémon de l’équipe. |             |
| Boule Fumée     | `smoke-ball`   | 2    | Objet à tenir. Permet au porteur de s’enfuir à coup sûr face à un Pokémon sauvage.                     |             |

### Élevage (2)

En combat, le Nœud Destin renvoie l’attirance ; à la pension, il transmet 5 IV des parents (la Pierre Stase transmet la nature).

| Objet        | Identifiant    | Gén. | Effet                                                                                           | Dans le jeu |
| ------------ | -------------- | ---- | ----------------------------------------------------------------------------------------------- | ----------- |
| Pierre Stase | `everstone`    | 2    | Objet à tenir. Une pierre étrange empêchant l’évolution.                                        | ✅          |
| Nœud Destin  | `destiny-knot` | 4    | Un long fil rouge vif à faire tenir à un Pokémon. Si le porteur tombe amoureux, l’ennemi aussi. | ✅          |

### Entraînement des EV (7)

| Objet            | Identifiant    | Gén. | Effet                                                                                                                                | Dans le jeu |
| ---------------- | -------------- | ---- | ------------------------------------------------------------------------------------------------------------------------------------ | ----------- |
| Bracelet Macho   | `macho-brace`  | 3    | Objet à tenir. Un bracelet dur et lourd qui permet au porteur de progresser plus vite, mais qui réduit sa Vitesse pendant le combat. |             |
| Poignet Pouvoir  | `power-bracer` | 4    | Objet à tenir. Permet à la stat d’Attaque de progresser plus vite, mais réduit la Vitesse pendant le combat.                         |             |
| Ceinture Pouvoir | `power-belt`   | 4    | Objet à tenir. Permet à la stat de Défense de progresser plus vite, mais réduit la Vitesse pendant le combat.                        |             |
| Lentille Pouvoir | `power-lens`   | 4    | Objet à tenir. Permet à la stat d’Attaque Spéciale de progresser plus vite, mais réduit la Vitesse pendant le combat.                |             |
| Bandeau Pouvoir  | `power-band`   | 4    | Objet à tenir. Permet à la stat de Défense Spéciale de progresser plus vite, mais réduit la Vitesse pendant le combat.               |             |
| Chaîne Pouvoir   | `power-anklet` | 4    | Objet à tenir. Permet à la stat de Vitesse de progresser plus vite, mais la réduit pendant le combat.                                |             |
| Poids Pouvoir    | `power-weight` | 4    | Objet à tenir. Permet aux PV max de progresser plus vite, mais réduit la Vitesse pendant le combat.                                  |             |

> **Encens et bébés.** Tenu par un parent à la pension, un encens donne un œuf du bébé : Encens Doux → Okéoké, Encens Plein → Goinfrex, Encens Mer → Azurill, Encens Fleur → Rozbouton, Encens Roc → Manzaï, Encens Bizarre → Mime Jr., Encens Veine → Ptiravi, Encens Pur → Korillon, Encens Vague → Babimanta.

## 4. Formes et objets propres à une espèce

### Méga-Gemmes (92)

Tenue, la Méga-Gemme permet la Méga-Évolution. « Z-A » : Légendes Pokémon Z-A et son extension (sans index de jeu dans PokeAPI).

| Objet           | Identifiant      | Gén. | Dans le jeu |
| --------------- | ---------------- | ---- | ----------- |
| Ectoplasmite    | `gengarite`      | 6    | ✅          |
| Gardevoirite    | `gardevoirite`   | 6    | ✅          |
| Pharampite      | `ampharosite`    | 6    | ✅          |
| Florizarrite    | `venusaurite`    | 6    | ✅          |
| Dracaufite X    | `charizardite-x` | 6    | ✅          |
| Tortankite      | `blastoisinite`  | 6    | ✅          |
| Mewtwoïte X     | `mewtwonite-x`   | 6    | ✅          |
| Mewtwoïte Y     | `mewtwonite-y`   | 6    | ✅          |
| Braségalite     | `blazikenite`    | 6    | ✅          |
| Charminite      | `medichamite`    | 6    | ✅          |
| Démolossite     | `houndoominite`  | 6    | ✅          |
| Galekingite     | `aggronite`      | 6    | ✅          |
| Branettite      | `banettite`      | 6    | ✅          |
| Tyranocivite    | `tyranitarite`   | 6    | ✅          |
| Cizayoxite      | `scizorite`      | 6    | ✅          |
| Scarabruite     | `pinsirite`      | 6    | ✅          |
| Ptéraïte        | `aerodactylite`  | 6    | ✅          |
| Lucarite        | `lucarionite`    | 6    | ✅          |
| Blizzarite      | `abomasite`      | 6    | ✅          |
| Kangourexite    | `kangaskhanite`  | 6    | ✅          |
| Léviatorite     | `gyaradosite`    | 6    | ✅          |
| Absolite        | `absolite`       | 6    | ✅          |
| Dracaufite Y    | `charizardite-y` | 6    | ✅          |
| Alakazamite     | `alakazite`      | 6    | ✅          |
| Scarhinoïte     | `heracronite`    | 6    | ✅          |
| Mysdibulite     | `mawilite`       | 6    | ✅          |
| Élecsprintite   | `manectite`      | 6    | ✅          |
| Carchacrokite   | `garchompite`    | 6    | ✅          |
| Latiasite       | `latiasite`      | 6    | ✅          |
| Latiosite       | `latiosite`      | 6    | ✅          |
| Laggronite      | `swampertite`    | 6    | ✅          |
| Jungkite        | `sceptilite`     | 6    | ✅          |
| Ténéfixite      | `sablenite`      | 6    | ✅          |
| Altarite        | `altarianite`    | 6    | ✅          |
| Gallamite       | `galladite`      | 6    | ✅          |
| Nanméouïte      | `audinite`       | 6    |             |
| Métalossite     | `metagrossite`   | 6    | ✅          |
| Sharpedite      | `sharpedonite`   | 6    | ✅          |
| Flagadossite    | `slowbronite`    | 6    | ✅          |
| Steelixite      | `steelixite`     | 6    | ✅          |
| Roucarnagite    | `pidgeotite`     | 6    | ✅          |
| Oniglalite      | `glalitite`      | 6    | ✅          |
| Diancite        | `diancite`       | 6    |             |
| Caméruptite     | `cameruptite`    | 6    | ✅          |
| Lockpinite      | `lopunnite`      | 6    | ✅          |
| Drattakite      | `salamencite`    | 6    | ✅          |
| Dardargnite     | `beedrillite`    | 6    | ✅          |
| Mélodelfite     | `clefablite`     | Z-A  | ✅          |
| Empiflorite     | `victreebelite`  | Z-A  | ✅          |
| Starossite      | `starminite`     | Z-A  | ✅          |
| Dracolossite    | `dragoninite`    | Z-A  | ✅          |
| Méganiumite     | `meganiumite`    | Z-A  | ✅          |
| Aligatueurite   | `feraligite`     | Z-A  | ✅          |
| Airmurite       | `skarmorite`     | Z-A  | ✅          |
| Momartikite     | `froslassite`    | Z-A  | ✅          |
| Heatranite      | `heatranite`     | Z-A  | ✅          |
| Darkraïte       | `darkranite`     | Z-A  | ✅          |
| Roitiflamite    | `emboarite`      | Z-A  |             |
| Minotaupite     | `excadrite`      | Z-A  |             |
| Brutapodite     | `scolipite`      | Z-A  |             |
| Baggaïdite      | `scraftinite`    | Z-A  |             |
| Ohmassacrite    | `eelektrossite`  | Z-A  |             |
| Lugulabrite     | `chandelurite`   | Z-A  |             |
| Blindépiquite   | `chesnaughtite`  | Z-A  |             |
| Goupelinite     | `delphoxite`     | Z-A  |             |
| Amphinolite     | `greninjite`     | Z-A  |             |
| Néméliosite     | `pyroarite`      | Z-A  |             |
| Floettite       | `floettite`      | Z-A  |             |
| Sepiatrocite    | `malamarite`     | Z-A  |             |
| Golgopathite    | `barbaracite`    | Z-A  |             |
| Kravarekite     | `dragalgite`     | Z-A  |             |
| Brutalibrite    | `hawluchanite`   | Z-A  |             |
| Zygardite       | `zygardite`      | Z-A  |             |
| Draïeulite      | `drampanite`     | Z-A  |             |
| Zeraorite       | `zeraorite`      | Z-A  |             |
| Hexadronite     | `falinksite`     | Z-A  |             |
| Raichuïte X     | `raichunite-x`   | Z-A  | ✅          |
| Raichuïte Y     | `raichunite-y`   | Z-A  | ✅          |
| Éokite          | `chimechite`     | Z-A  | ✅          |
| Absolite Z      | `absolite-z`     | Z-A  | ✅          |
| Étouraptorite   | `staraptite`     | Z-A  | ✅          |
| Carchacrokite Z | `garchompite-z`  | Z-A  | ✅          |
| Lucarite Z      | `lucarionite-z`  | Z-A  | ✅          |
| Golemastokite   | `golurkite`      | Z-A  |             |
| Mistigrixite    | `meowsticite`    | Z-A  |             |
| Crabominablite  | `crabominite`    | Z-A  |             |
| Sarmuraïte      | `golisopite`     | Z-A  |             |
| Magearnite      | `magearnite`     | Z-A  |             |
| Scovilainite    | `scovillainite`  | Z-A  |             |
| Glaivodite      | `baxcalibrite`   | Z-A  |             |
| Nigirigonite    | `tatsugirinite`  | Z-A  |             |
| Floréclatite    | `glimmoranite`   | Z-A  |             |

### Cristaux Z (29)

Version tenue (`--held`) ; PokeAPI a aussi une version `--bag` de chacun. Les 18 premiers sont liés à un type, les autres à une espèce.

| Objet          | Identifiant           | Gén. | Dans le jeu |
| -------------- | --------------------- | ---- | ----------- |
| Normazélite    | `normalium-z--held`   | 7    |             |
| Pyrozélite     | `firium-z--held`      | 7    |             |
| Aquazélite     | `waterium-z--held`    | 7    |             |
| Voltazélite    | `electrium-z--held`   | 7    |             |
| Florazélite    | `grassium-z--held`    | 7    |             |
| Cryozélite     | `icium-z--held`       | 7    |             |
| Combazélite    | `fightinium-z--held`  | 7    |             |
| Toxizélite     | `poisonium-z--held`   | 7    |             |
| Terrazélite    | `groundium-z--held`   | 7    |             |
| Aérozélite     | `flyinium-z--held`    | 7    |             |
| Psychézélite   | `psychium-z--held`    | 7    |             |
| Insectozélite  | `buginium-z--held`    | 7    |             |
| Rocazélite     | `rockium-z--held`     | 7    |             |
| Spectrozélite  | `ghostium-z--held`    | 7    |             |
| Dracozélite    | `dragonium-z--held`   | 7    |             |
| Ténébrozélite  | `darkinium-z--held`   | 7    |             |
| Métallozélite  | `steelium-z--held`    | 7    |             |
| Nymphézélite   | `fairium-z--held`     | 7    |             |
| Pikazélite     | `pikanium-z--held`    | 7    |             |
| Archézélite    | `decidium-z--held`    | 7    |             |
| Félinozélite   | `incinium-z--held`    | 7    |             |
| Oratozélite    | `primarium-z--held`   | 7    |             |
| Tokozélite     | `tapunium-z--held`    | 7    |             |
| Marshadozélite | `marshadium-z--held`  | 7    |             |
| Aloraïzélite   | `aloraichium-z--held` | 7    |             |
| Ronflézélite   | `snorlium-z--held`    | 7    |             |
| Évolizélite    | `eevium-z--held`      | 7    |             |
| Mewzélite      | `mewnium-z--held`     | 7    |             |
| Pikachazélite  | `pikashunium-z--held` | 7    |             |

### ROM (Silvallié) (17)

Change le type de Silvallié (Système Alpha) et de son attaque Coup Varia-Type.

| Objet        | Identifiant       | Gén. | Dans le jeu |
| ------------ | ----------------- | ---- | ----------- |
| ROM Combat   | `fighting-memory` | 7    |             |
| ROM Vol      | `flying-memory`   | 7    |             |
| ROM Poison   | `poison-memory`   | 7    |             |
| ROM Sol      | `ground-memory`   | 7    |             |
| ROM Roche    | `rock-memory`     | 7    |             |
| ROM Insecte  | `bug-memory`      | 7    |             |
| ROM Spectre  | `ghost-memory`    | 7    |             |
| ROM Acier    | `steel-memory`    | 7    |             |
| ROM Feu      | `fire-memory`     | 7    |             |
| ROM Eau      | `water-memory`    | 7    |             |
| ROM Plante   | `grass-memory`    | 7    |             |
| ROM Électrik | `electric-memory` | 7    |             |
| ROM Psy      | `psychic-memory`  | 7    |             |
| ROM Glace    | `ice-memory`      | 7    |             |
| ROM Dragon   | `dragon-memory`   | 7    |             |
| ROM Ténèbres | `dark-memory`     | 7    |             |
| ROM Fée      | `fairy-memory`    | 7    |             |

### Objets de forme des légendaires (18)

Gemmes Bleue et Rouge : PokeAPI les range en objets rares ; dans Rubis Oméga / Saphir Alpha, tenues, elles déclenchent la Primo-Résurgence. Globes : Légendes Pokémon : Arceus.

| Objet               | Identifiant        | Gén. | Effet                                                                                                             | Dans le jeu |
| ------------------- | ------------------ | ---- | ----------------------------------------------------------------------------------------------------------------- | ----------- |
| Orbe Adamant        | `adamant-orb`      | 4    | Un orbe très brillant qui augmente la puissance des capacités de types Dragon et Acier s’il est porté par Dialga. |             |
| Orbe Perlé          | `lustrous-orb`     | 4    | Un bel orbe luisant qui augmente la puissance des capacités de types Dragon et Eau s’il est porté par Palkia.     |             |
| Orbe Platiné        | `griseous-orb`     | 4    | Un mystérieux objet destiné à Giratina. Améliore les capacités de types Dragon et Spectre.                        | ✅          |
| Globe Adamant       | `adamant-crystal`  | 8    | Ce grand cristal brillant débordant de puissance permet à Dialga de changer de forme quand celui-ci le tient.     | ✅          |
| Globe Perlé         | `lustrous-globe`   | 8    | Cette grande sphère brillante débordant de puissance permet à Palkia de changer de forme quand celui-ci la tient. | ✅          |
| Globe Platiné       | `griseous-core`    | 8    | Ce grand cristal brillant débordant de puissance permet à Giratina de changer de forme quand celui-ci le tient.   |             |
| Gemme Bleue         | `blue-orb`         | 3    | * Tenue par Kyogre : Primo-Résurgence en Primo-Kyogre au début du combat.                                         | ✅          |
| Gemme Rouge         | `red-orb`          | 3    | * Tenue par Groudon : Primo-Résurgence en Primo-Groudon au début du combat.                                       | ✅          |
| Épée Rouillée       | `rusted-sword`     | 8    | * Tenue par Zacian : Forme Couronnée (Attaque en hausse, type Fée/Acier).                                         |             |
| Bouclier Rouillé    | `rusted-shield`    | 8    | * Tenu par Zamazenta : Forme Couronnée (défenses en hausse, type Combat/Acier).                                   |             |
| Masque Turquoise    | `teal-mask`        | 9    | * Tenu par Ogerpon : Masque Turquoise (type Plante), +20 % de puissance.                                          |             |
| Masque du Puits     | `wellspring-mask`  | 9    | Un masque en bois orné de cristaux. Si Ogerpon le tient, il prend le type Eau lors des combats.                   |             |
| Masque du Fourneau  | `hearthflame-mask` | 9    | Un masque en bois orné de cristaux. Si Ogerpon le tient, il prend le type Feu lors des combats.                   |             |
| Masque de la Pierre | `cornerstone-mask` | 9    | Un masque en bois orné de cristaux. Si Ogerpon le tient, il prend le type Roche lors des combats.                 |             |
| Module Aqua         | `douse-drive`      | 5    | Tenu par Genesect, ce module change la capacité Techno-Buster en une capacité de type Eau.                        |             |
| Module Choc         | `shock-drive`      | 5    | Tenu par Genesect, ce module change la capacité Techno-Buster en une capacité de type Électrik.                   |             |
| Module Pyro         | `burn-drive`       | 5    | Tenu par Genesect, ce module change la capacité Techno-Buster en une capacité de type Feu.                        |             |
| Module Cryo         | `chill-drive`      | 5    | Tenu par Genesect, ce module change la capacité Techno-Buster en une capacité de type Glace.                      |             |

### Bonus d’une espèce (9)

| Objet         | Identifiant      | Gén. | Effet                                                                                                                          | Dans le jeu |
| ------------- | ---------------- | ---- | ------------------------------------------------------------------------------------------------------------------------------ | ----------- |
| Balle Lumière | `light-ball`     | 2    | Objet à faire tenir à Pikachu. Un orbe énigmatique qui augmente son Attaque et son Attaque Spéciale.                           |             |
| Masse Os      | `thick-club`     | 2    | Objet à faire tenir à Osselait ou Ossatueur. Un os dur qui augmente leur Attaque.                                              |             |
| Poireau       | `stick`          | 2    | Objet à faire tenir à Canarticho ou à Palarticho. Un poireau très long et solide qui augmente son taux de critiques.           |             |
| Poing Chance  | `lucky-punch`    | 2    | Objet à faire tenir à Leveinard. Une paire de gants qui augmente son taux de critiques.                                        |             |
| Poudre Métal  | `metal-powder`   | 2    | Objet à faire tenir à Métamorph. Cette poudre étrange, très fine mais résistante, augmente sa Défense.                         |             |
| Poudre Vite   | `quick-powder`   | 4    | Objet à faire tenir à Métamorph. Cette poudre étrange, très fine mais résistante, augmente sa Vitesse.                         |             |
| Rosée Âme     | `soul-dew`       | 3    | Objet à faire tenir à Latios ou Latias. Un orbe prodigieux qui augmente la puissance de leurs capacités de type Psy ou Dragon. |             |
| Dent Océan    | `deep-sea-tooth` | 3    | Objet à faire tenir à Coquiperl. Une dent de couleur argent qui augmente son Attaque Spéciale.                                 | ✅          |
| Écaille Océan | `deep-sea-scale` | 3    | Objet à faire tenir à Coquiperl. Une écaille de couleur rose qui augmente sa Défense Spéciale.                                 | ✅          |

## 5. Évolution par objet tenu

L’objet est tenu pendant un échange, une montée de niveau ou une rotation (Charmilly). Les objets qui s’utilisent directement (pierres, pommes, théières…) sont à l’annexe B.

| Objet           | Identifiant        | Gén. | Évolution                                                                     | Dans le jeu |
| --------------- | ------------------ | ---- | ----------------------------------------------------------------------------- | ----------- |
| Roche Royale    | `kings-rock`       | 2    | Têtarte → Tarpaud, Ramoloss → Roigada (échange)                               | ✅          |
| Peau Métal      | `metal-coat`       | 2    | Insécateur → Cizayox, Onix → Steelix (échange)                                | ✅          |
| Écaille Draco   | `dragon-scale`     | 2    | Hypocéan → Hyporoi (échange)                                                  | ✅          |
| Améliorator     | `up-grade`         | 2    | Porygon → Porygon2 (échange)                                                  | ✅          |
| CD Douteux      | `dubious-disc`     | 4    | Porygon2 → Porygon-Z (échange)                                                | ✅          |
| Protecteur      | `protector`        | 4    | Rhinoféros → Rhinastoc (échange)                                              | ✅          |
| Électriseur     | `electirizer`      | 4    | Élektek → Élekable (échange)                                                  | ✅          |
| Magmariseur     | `magmarizer`       | 4    | Magmar → Maganon (échange)                                                    | ✅          |
| Tissu Fauche    | `reaper-cloth`     | 4    | Téraclope → Noctunoir (échange)                                               | ✅          |
| Griffe Rasoir   | `razor-claw`       | 4    | Farfuret → Dimoret (niveau, la nuit)                                          | ✅          |
| Croc Rasoir     | `razor-fang`       | 4    | Scorplane → Scorvol (niveau, la nuit)                                         | ✅          |
| Pierre Ovale    | `oval-stone`       | 4    | Ptiravi → Leveinard (niveau, le jour)                                         | ✅          |
| Dent Océan      | `deep-sea-tooth`   | 3    | Coquiperl → Serpang (échange)                                                 | ✅          |
| Écaille Océan   | `deep-sea-scale`   | 3    | Coquiperl → Rosabyss (échange)                                                | ✅          |
| Bel’Écaille     | `prism-scale`      | 5    | Barpau → Milobellus (échange)                                                 | ✅          |
| Chantibonbon    | `whipped-dream`    | 6    | Sucroquin → Cupcanaille (échange)                                             | ✅          |
| Sachet Senteur  | `sachet`           | 6    | Fluvetin → Cocotine (échange)                                                 | ✅          |
| Fraise en Sucre | `strawberry-sweet` | 8    | Crèmy → Charmilly (tenu pendant la rotation ; le Sucre choisit la décoration) | ✅          |
| Cœur en Sucre   | `love-sweet`       | 8    | Crèmy → Charmilly (tenu pendant la rotation ; le Sucre choisit la décoration) | ✅          |
| Baie en Sucre   | `berry-sweet`      | 8    | Crèmy → Charmilly (tenu pendant la rotation ; le Sucre choisit la décoration) | ✅          |
| Trèfle en Sucre | `clover-sweet`     | 8    | Crèmy → Charmilly (tenu pendant la rotation ; le Sucre choisit la décoration) | ✅          |
| Fleur en Sucre  | `flower-sweet`     | 8    | Crèmy → Charmilly (tenu pendant la rotation ; le Sucre choisit la décoration) | ✅          |
| Étoile en Sucre | `star-sweet`       | 8    | Crèmy → Charmilly (tenu pendant la rotation ; le Sucre choisit la décoration) | ✅          |
| Ruban en Sucre  | `ribbon-sweet`     | 8    | Crèmy → Charmilly (tenu pendant la rotation ; le Sucre choisit la décoration) | ✅          |

## 6. Baies (effet quand elles sont tenues)

### Soin et statut (10)

| Objet       | Identifiant    | Gén. | Effet                                                                                      | Dans le jeu |
| ----------- | -------------- | ---- | ------------------------------------------------------------------------------------------ | ----------- |
| Baie Ceriz  | `cheri-berry`  | 2    | Une Baie qui soigne la paralysie lorsqu’elle est tenue par un Pokémon.                     |             |
| Baie Maron  | `chesto-berry` | 2    | Une Baie qui soigne la somnolence lorsqu’elle est tenue par un Pokémon.                    |             |
| Baie Pêcha  | `pecha-berry`  | 2    | Une Baie qui soigne l’empoisonnement lorsqu’elle est tenue par un Pokémon.                 |             |
| Baie Fraive | `rawst-berry`  | 2    | Une Baie qui soigne une brûlure lorsqu’elle est tenue par un Pokémon.                      |             |
| Baie Willia | `aspear-berry` | 2    | Une Baie qui soigne le gel lorsqu’elle est tenue par un Pokémon.                           |             |
| Baie Mepo   | `leppa-berry`  | 2    | Une Baie qui restaure 10 PP lorsqu’elle est tenue par un Pokémon.                          |             |
| Baie Oran   | `oran-berry`   | 2    | Une Baie qui restaure 10 PV lorsqu’elle est tenue par un Pokémon.                          |             |
| Baie Kika   | `persim-berry` | 2    | Une Baie qui soigne la confusion lorsqu’elle est tenue par un Pokémon.                     |             |
| Baie Prine  | `lum-berry`    | 2    | Une Baie qui soigne toutes les altérations de statut lorsqu’elle est tenue par un Pokémon. |             |
| Baie Sitrus | `sitrus-berry` | 2    | Une Baie qui restaure quelques PV lorsqu’elle est tenue par un Pokémon.                    | ✅          |

### Soin qui peut rendre confus (5)

Rend confus si le Pokémon n’aime pas ce goût (selon sa nature).

| Objet       | Identifiant    | Gén. | Effet                                                                                                    | Dans le jeu |
| ----------- | -------------- | ---- | -------------------------------------------------------------------------------------------------------- | ----------- |
| Baie Figuy  | `figy-berry`   | 3    | Tenue, cette Baie restaure des PV en cas de besoin, mais rend le Pokémon confus si son goût lui déplaît. |             |
| Baie Wiki   | `wiki-berry`   | 3    | Tenue, cette Baie restaure des PV en cas de besoin, mais rend le Pokémon confus si son goût lui déplaît. |             |
| Baie Mago   | `mago-berry`   | 3    | Tenue, cette Baie restaure des PV en cas de besoin, mais rend le Pokémon confus si son goût lui déplaît. |             |
| Baie Gowav  | `aguav-berry`  | 3    | Tenue, cette Baie restaure des PV en cas de besoin, mais rend le Pokémon confus si son goût lui déplaît. |             |
| Baie Papaya | `iapapa-berry` | 3    | Tenue, cette Baie restaure des PV en cas de besoin, mais rend le Pokémon confus si son goût lui déplaît. |             |

### Baies « en cas de besoin » (à 1/4 des PV) (9)

| Objet       | Identifiant    | Gén. | Effet                                                                                   | Dans le jeu |
| ----------- | -------------- | ---- | --------------------------------------------------------------------------------------- | ----------- |
| Baie Lichii | `liechi-berry` | 3    | Tenue, cette Baie augmente l’Attaque en cas de besoin.                                  |             |
| Baie Lingan | `ganlon-berry` | 3    | Tenue, cette Baie augmente la Défense en cas de besoin.                                 |             |
| Baie Sailak | `salac-berry`  | 3    | Tenue, cette Baie augmente la Vitesse en cas de besoin.                                 |             |
| Baie Pitaye | `petaya-berry` | 3    | Tenue, cette Baie augmente l’Attaque Spéciale en cas de besoin.                         |             |
| Baie Abriko | `apicot-berry` | 3    | Tenue, cette Baie augmente la Défense Spéciale en cas de besoin.                        |             |
| Baie Lansat | `lansat-berry` | 3    | Tenue, cette Baie augmente le taux de critiques en cas de besoin.                       |             |
| Baie Frista | `starf-berry`  | 3    | Tenue, cette Baie augmente beaucoup une des stats en cas de besoin.                     |             |
| Baie Micle  | `micle-berry`  | 4    | Tenue, cette Baie augmente une fois la Précision d’une capacité en cas de besoin.       |             |
| Baie Chérim | `custap-berry` | 4    | Tenue, cette Baie permet d’utiliser une capacité en priorité une fois en cas de besoin. |             |

### Baies de résistance à un type (18)

Divisent par deux les dégâts d’une attaque super efficace de ce type (Baie Zalis : n’importe quelle attaque Normal).

| Objet       | Identifiant    | Gén. | Effet                                                                                                                     | Dans le jeu |
| ----------- | -------------- | ---- | ------------------------------------------------------------------------------------------------------------------------- | ----------- |
| Baie Chocco | `occa-berry`   | 4    | Tenue, cette Baie réduit les dégâts subis lorsque le Pokémon est touché par une capacité super efficace de type Feu.      |             |
| Baie Pocpoc | `passho-berry` | 4    | Tenue, cette Baie réduit les dégâts subis lorsque le Pokémon est touché par une capacité super efficace de type Eau.      |             |
| Baie Parma  | `wacan-berry`  | 4    | Tenue, cette Baie réduit les dégâts subis lorsque le Pokémon est touché par une capacité super efficace de type Électrik. |             |
| Baie Ratam  | `rindo-berry`  | 4    | Tenue, cette Baie réduit les dégâts subis lorsque le Pokémon est touché par une capacité super efficace de type Plante.   |             |
| Baie Nanone | `yache-berry`  | 4    | Tenue, cette Baie réduit les dégâts subis lorsque le Pokémon est touché par une capacité super efficace de type Glace.    |             |
| Baie Pomroz | `chople-berry` | 4    | Tenue, cette Baie réduit les dégâts subis lorsque le Pokémon est touché par une capacité super efficace de type Combat.   |             |
| Baie Kébia  | `kebia-berry`  | 4    | Tenue, cette Baie réduit les dégâts subis lorsque le Pokémon est touché par une capacité super efficace de type Poison.   |             |
| Baie Jouca  | `shuca-berry`  | 4    | Tenue, cette Baie réduit les dégâts subis lorsque le Pokémon est touché par une capacité super efficace de type Sol.      |             |
| Baie Cobaba | `coba-berry`   | 4    | Tenue, cette Baie réduit les dégâts subis lorsque le Pokémon est touché par une capacité super efficace de type Vol.      |             |
| Baie Yapap  | `payapa-berry` | 4    | Tenue, cette Baie réduit les dégâts subis lorsque le Pokémon est touché par une capacité super efficace de type Psy.      |             |
| Baie Panga  | `tanga-berry`  | 4    | Tenue, cette Baie réduit les dégâts subis lorsque le Pokémon est touché par une capacité super efficace de type Insecte.  |             |
| Baie Charti | `charti-berry` | 4    | Tenue, cette Baie réduit les dégâts subis lorsque le Pokémon est touché par une capacité super efficace de type Roche.    |             |
| Baie Sédra  | `kasib-berry`  | 4    | Tenue, cette Baie réduit les dégâts subis lorsque le Pokémon est touché par une capacité super efficace de type Spectre.  |             |
| Baie Fraigo | `haban-berry`  | 4    | Tenue, cette Baie réduit les dégâts subis lorsque le Pokémon est touché par une capacité super efficace de type Dragon.   |             |
| Baie Lampou | `colbur-berry` | 4    | Tenue, cette Baie réduit les dégâts subis lorsque le Pokémon est touché par une capacité super efficace de type Ténèbres. |             |
| Baie Babiri | `babiri-berry` | 4    | Tenue, cette Baie réduit les dégâts subis lorsque le Pokémon est touché par une capacité super efficace de type Acier.    |             |
| Baie Zalis  | `chilan-berry` | 4    | Tenue, cette Baie réduit les dégâts subis lorsque le Pokémon est touché par une capacité de type Normal.                  |             |
| Baie Selro  | `roseli-berry` | 6    | Tenue, cette Baie réduit les dégâts subis lorsque le Pokémon est touché par une capacité super efficace de type Fée.      |             |

### Riposte et défense (5)

| Objet       | Identifiant     | Gén. | Effet                                                                                                     | Dans le jeu |
| ----------- | --------------- | ---- | --------------------------------------------------------------------------------------------------------- | ----------- |
| Baie Enigma | `enigma-berry`  | 3    | Tenue, cette Baie restaure des PV au Pokémon s’il subit une attaque super efficace.                       |             |
| Baie Jaboca | `jaboca-berry`  | 4    | Si le Pokémon qui tient cette Baie est touché par une capacité physique, son attaquant subit des dégâts.  |             |
| Baie Pommo  | `rowap-berry`   | 4    | Si le Pokémon qui tient cette Baie est touché par une capacité spéciale, son attaquant subit des dégâts.  |             |
| Baie Éka    | `kee-berry`     | 6    | Tenue, cette Baie augmente la Défense du Pokémon lorsqu’il est touché par une capacité physique.          |             |
| Baie Rangma | `maranga-berry` | 6    | Tenue, cette Baie augmente la Défense Spéciale du Pokémon lorsqu’il est touché par une capacité spéciale. |             |

## 7. Concours et courrier

### Foulards de concours (5)

| Objet         | Identifiant    | Gén. | Effet                                                                  | Dans le jeu |
| ------------- | -------------- | ---- | ---------------------------------------------------------------------- | ----------- |
| Foulard Rouge | `red-scarf`    | 3    | Objet à tenir. Augmente le Sang-froid d’un Pokémon dans les concours.  |             |
| Foulard Bleu  | `blue-scarf`   | 3    | Objet à tenir. Augmente la Beauté d’un Pokémon dans les concours.      |             |
| Foulard Rose  | `pink-scarf`   | 3    | Objet à tenir. Augmente la Grâce d’un Pokémon dans les concours.       |             |
| Foulard Vert  | `green-scarf`  | 3    | Objet à tenir. Augmente l’Intelligence d’un Pokémon dans les concours. |             |
| Foulard Jaune | `yellow-scarf` | 3    | Objet à tenir. Augmente la Robustesse d’un Pokémon dans les concours.  |             |

### Lettres (36)

Tenues pour porter un message (2e à 5e génération), sans effet : Lettre Herbe, Lettre Feu, Lettre Mer, Lett. Pétale, Lettre Mine, Lettre Acier, Lettre Coeur, Lettre Neige, Lettre Cosmo, Lettre Avion, Lettremosaïk, Lettre Brik, Lettre Oranj, Lettre Port, Lettre Brill, Lettre Méca, Lettre Bois, Lettre Vague, Lettre Bulle, Lettre Ombre, Lettre Tropi, Lettre Songe, Lettre Cool, Lettre Retro, Lettre Salut, Lettre Fan, Lettre Invit, Lettre Merci, Lettre Demande, Lettre Avis, Lettre Réponse, Lettre Pont S, Lettre Pont Y, Lettre Pont F, Lettre Pont H, Lettre Pont I.

## Annexe A : tenables mais sans effet porté

Depuis la 5e génération, presque tout objet qui n’est pas un objet rare (clé) peut être tenu, sans effet. PokeAPI marque « tenables » ceux-ci :

- **Balls** : Master Ball ✅, Hyper Ball ✅, Super Ball ✅, Poké Ball ✅, Safari Ball.
- **Balls spéciales** : Filet Ball, Scuba Ball, Faiblo Ball, Bis Ball, Chrono Ball, Luxe Ball, Honor Ball ✅, Sombre Ball, Soin Ball, Rapide Ball, Mémoire Ball.
- **Soins** : Potion, Guérison, Potion Max, Hyper Potion, Super Potion, Eau Fraîche, Soda Cool, Limonade, Lait Meumeu, Poudrénergie, Racinénergie, Jus de Baie.
- **Soins de statut** : Antidote, Anti-Brûle, Antigel, Réveil, Anti-Para, Total Soin, Poudre Soin, Lava Cookie, Vieux Gâteau.
- **Rappels** : Rappel ✅, Rappel Max, Herbe Rappel, Cendre Sacrée.
- **PP** : Huile, Huile Max, Élixir, Élixir Max.
- **Vitamines** : PV Plus, Protéine, Fer, Carbone, Calcium, Super Bonbon ✅, PP Plus, Zinc, PP Max.
- **Objets de combat (Attaque +…)** : Garde-Stats, Muscle +, Attaque +, Défense +, Vitesse +, Précision +, Atq. Spé. +, Déf. Spé. +.
- **Exploration** : Poké Poupée, Queue Skitty, Flûte Noire, Flûte Blanche.
- **Flûtes** : Flûte Bleue, Flûte Jaune, Flûte Rouge.

Baies sans effet en combat : Baie Grena ✅, Baie Alga, Baie Qualot, Baie Lonme, Baie Résin, Baie Tamato, Baie Framby ✅, Baie Remu, Baie Nanab ✅, Baie Repoi, Baie Nanana, Baie Siam, Baie Mangou, Baie Rabuta, Baie Tronci, Baie Kiwan, Baie Palma, Baie Stekpa, Baie Durin, Baie Myrte (les six premières baissent les EV et montent le bonheur ; les autres servent aux Pokéblocs et Poffins).

## Annexe B : objets d’évolution ou de forme qui s’utilisent (pas tenus)

Pour éviter la confusion : ils agissent quand on les utilise sur le Pokémon.

- **Évolution** : Pierre Soleil ✅, Pierre Lune ✅, Pierre Feu ✅, Pierre Foudre ✅, Pierre Eau ✅, Pierre Plante ✅, Pierre Éclat ✅, Pierre Nuit ✅, Pierre Aube ✅, Pierre Glace ✅, Pomme Sucrée ✅, Pomme Acidulée ✅, Théière Fêlée ✅, Théière Ébréchée ✅, Armure de la Rancune ✅, Pomme Nectar ✅, Bol Médiocre ✅, Bol Exceptionnel ✅, Fil de Liaison ✅, Obsidienne ✅, Bloc de Tourbe ✅, Métal Composite ✅, Bracelet Galanoa ✅, Couronne Galanoa ✅, Rouleau des Ténèbres ✅, Rouleau de l'Eau ✅, Armure de la Fortune ✅.
- **Forme** : Gracidée ✅, Nectar Rouge, Nectar Jaune, Nectar Rose, Nectar Mauve, plus les objets de Zygarde, Necrozma, Kyurem, Sylvanus, etc. (rangés par PokeAPI en objets rares).
