---
name: equilibrage
description: Analyse l'équilibre des trois monnaies de Dexpedition (Poké Dollars ₽, jetons du casino, Points Combat « PC ») à partir du contenu du jeu — gains par jour, temps pour s'offrir chaque article ou lot, boucles d'argent, valeur d'une monnaie dans une autre — et simule un changement de prix sans rien modifier. À utiliser pour toute question d'économie ou de prix, par exemple « est-ce trop cher ? », « combien de jours pour Porygon ? », « et si le jeton coûtait 500 ₽ ? ».
argument-hint: '[pokedollars | jetons | pc | question ou essai en français]'
allowed-tools: Read, Grep, Glob, Bash(pnpm --silent --filter @poke/api exec tsx ../../.claude/skills/equilibrage/bilan.mjs *), PowerShell(pnpm --silent --filter @poke/api exec tsx ../../.claude/skills/equilibrage/bilan.mjs *)
---

# Équilibrage des monnaies

Un script calcule les chiffres avec les règles de `game-core` ; ton rôle est de les interpréter.
Ne recalcule rien de tête et n'invente aucun chiffre.

Demande : $ARGUMENTS

## 1. Lancer le bilan

Depuis la racine du dépôt (environ une seconde, sans danger pendant `pnpm dev` : la base n'est pas
ouverte) :

```sh
pnpm --silent --filter @poke/api exec tsx ../../.claude/skills/equilibrage/bilan.mjs [options]
```

| Option                     | Effet                                                              |
| -------------------------- | ------------------------------------------------------------------ |
| `--monnaie jetons`         | `pokedollars`, `jetons`, `pc` ou `tout` (par défaut)               |
| `--etape johto`            | Une étape seulement : tout est fini jusqu'à cette région           |
| `--profil assidu`          | Profil des tableaux détaillés (`regulier` par défaut)              |
| `--contenu <fichier>`      | Un export de l'admin au lieu de `content/game-content.json`        |
| `--avec <chemin>=<valeur>` | Essai, répétable : affiche avant / après, ne modifie aucun fichier |
| `--mesures`                | Noms des mesures utilisables comme cibles                          |

« PC » veut dire ici Points Combat, pas le PC où sont rangés les Pokémon.

Chemins d'essai utiles (une liste se parcourt par `id`) : `balance.casino.coinPrice`,
`balance.casino.prizes.porygon.coins`, `balance.casino.symbols.seven.payout`,
`balance.arenas.battlePoints`, `balance.arenas.cooldownMinutes`, `shopEntries.<id>.price`,
`trainers.<id>.money`, `dungeons.<id>.money`, `items.<id>.sellPrice`.

Pour « et si… », traduis la demande en `--avec`. Si l'identifiant n'est pas évident, cherche-le dans
le contenu avec Grep.

## 2. Lire les chiffres

- **Prudent** : combats et donjons, sans aucun bonus d'argent. C'est la référence des « jours ».
- **Maximum** : borne théorique (toutes les collections, tout le Musée, Pièce Rune au dernier
  niveau, meilleure zone, fouille et baies revendues). Aux premières étapes, personne ne l'atteint.
- **Balls** : la grosse dépense récurrente. Compare leur coût au gain prudent avant de conclure
  qu'un joueur est riche.
- **Machine à sous** : 100 % ou plus de retour crée de l'argent sans fin.
- **Un PC vaut (₽)** : des écarts forts entre objets montrent un prix qui détonne. Les jetons ne se
  revendent pas ; les PC ne deviennent des ₽ qu'en revendant un objet.

Cherche, dans cet ordre : boucles d'argent, article inutile car toujours moins cher ailleurs,
monnaie sans dépense intéressante, prix qui ne pèse plus rien ou bloque trop longtemps, rupture
brutale entre deux étapes ou entre deux profils.

## 3. Ne juger qu'avec une cible

Les cibles sont dans `reglages.json` (`cibles`). Sans cible, dis **« non évalué »** : présente le
chiffre et demande à l'utilisateur ce qu'il vise, sans décréter que c'est bon ou mauvais. Une boucle
d'argent ou une machine à 100 % reste un défaut, avec ou sans cible.

Quand l'utilisateur donne un objectif (« un lot de casino = une semaine »), propose de l'ajouter :

```json
{ "mesure": "jetons.jours.porygon", "etape": "johto", "profil": "regulier", "min": 5, "max": 10 }
```

`etape` absente = toutes les étapes ; `profil` absent = `regulier` ; `min` ou `max` peut manquer.

## 4. Répondre

En français, court : la réponse à la question d'abord, puis au plus cinq constats classés par
importance, chacun avec son chiffre. Pour chaque correction proposée, lance l'essai `--avec` et
donne l'avant / après. Termine par les hypothèses qui pèsent sur la conclusion.

## Limites à rappeler quand elles comptent

- Les profils (connexions, combats, victoires…) sont des **suppositions** de `reglages.json`, pas
  des mesures. La page Télémétrie de l'admin donne les vrais gains ; s'ils diffèrent, propose de
  corriger les profils.
- `content/game-content.json` est le contenu **local**. Pour la production : dans l'admin de
  production, tableau de bord, « Exporter (JSON) », puis `--contenu <chemin complet du fichier>`.
- Points Combat : calculés à renommée égale ; le nombre d'arènes à défier est supposé.
- Non comptés : talents (Ramassage : +10 % d'argent), coffres de guilde, objets offerts par les
  quêtes et les collections, coût de création d'une guilde, limite d'achat par semaine.

## Interdits

Ce skill analyse. Ne modifie ni le contenu, ni `game-content.json`, ni la base, et n'écris pas de
migration sans demande explicite. Pour appliquer un prix : l'utilisateur le change dans l'admin, ou
demande une migration ciblée (`docs/RECETTES.md`). `reglages.json` ne change qu'avec son accord.
