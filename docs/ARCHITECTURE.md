# Architecture de Dexpedition

La carte du projet : ce que contient chaque dossier, comment une action du joueur traverse le
code, et les quelques mécanismes qu'il faut connaître avant de modifier quoi que ce soit.

Voir aussi : [GLOSSAIRE.md](GLOSSAIRE.md) (les mots du jeu et leur nom dans le code),
[RECETTES.md](RECETTES.md) (comment ajouter telle ou telle chose), [DECISIONS.md](DECISIONS.md)
(pourquoi c'est fait ainsi).

## 1. Vue d'ensemble

Dexpedition est un jeu web « idle » : le joueur lance des activités qui durent (expéditions,
pension, combats…), ferme le jeu, et revient chercher le résultat. Trois règles en découlent et
structurent tout le code :

1. **Le serveur décide de tout.** Le navigateur affiche et demande ; il ne calcule jamais un
   résultat qui compte.
2. **Tout résultat se recalcule à partir d'une graine.** Au lancement d'une activité, le serveur
   tire une graine et l'enregistre. Le résultat n'est calculé qu'à la réclamation, par une fonction
   pure : même graine, même contenu, même résultat.
3. **Rien ne tourne pendant l'absence du joueur.** Pas de tâche par joueur : le temps écoulé est
   « rattrapé » à sa prochaine requête.

```
apps/
  web/      Le jeu (React, Vite, Tailwind, TanStack Query)
  admin/    Le panneau d'administration (même pile, avec React Router)
  api/      Le serveur (Fastify, Better Auth, Drizzle)
packages/
  data/       Données PokéAPI importées (JSON) : espèces, formes, types, évolutions…
  content/    Schémas (Zod) du contenu réglable dans l'admin, cohérence, contenu de test
  game-core/  Règles du jeu, en fonctions pures : aucune base, aucun réseau, aucune horloge
  shared/     Contrat de l'API : schémas des entrées, types des réponses
  client/     Client HTTP de l'API (`api()`, `ApiError`, réessais), commun au jeu et à l'admin
  db/         Schéma Drizzle, migrations, contenu versionné, journal d'admin
scripts/
  import-pokeapi/  Régénère packages/data depuis PokéAPI, télécharge les sprites
  load-test/       Scénario de charge
content/
  game-content.json  Instantané du contenu publié (voir section 4)
deploy/     Scripts et configuration du serveur de production
docs/       Cette documentation, les guides d'exploitation, les plans
.claude/skills/equilibrage/  Skill Claude Code `/equilibrage` : bilan des trois monnaies (lecture seule)
```

## 2. Qui dépend de qui

Les flèches se lisent « importe ». Elles ne vont que dans un sens, et ESLint le vérifie
(`eslint.config.js`, « frontières entre paquets »).

```
data  ◄──  content  ◄──  game-core  ◄──┬──  shared  ◄──┬──  web
                                       │               ├──  admin
                                       └──  db  ◄──────┴──  api   (web et admin n'importent pas db)

client  ◄──  web, admin   (client n'importe aucun paquet)
```

| Paquet      | Peut importer                   | Ne doit jamais importer        |
| ----------- | ------------------------------- | ------------------------------ |
| `data`      | rien                            | tout le reste                  |
| `content`   | `data`                          | `game-core`, `db`, `shared`    |
| `game-core` | `data`, `content`               | `db`, `shared`, Fastify, React |
| `shared`    | `data`, `content`, `game-core`  | `db`                           |
| `db`        | `content`, types de `game-core` | `shared`, les applications     |
| `client`    | rien                            | tous les autres paquets        |
| `web`       | tout sauf `db`                  | `db`, Drizzle, Fastify         |
| `admin`     | tout sauf `db`, et `web`        | `db`, Drizzle, Fastify         |
| `api`       | tous les paquets                | `web`, `admin`                 |

Conséquence utile : **`game-core` tourne aussi dans le navigateur.** Le jeu s'en sert pour
afficher des aperçus (puissance d'une équipe, chances de capture, XP attendue) avec exactement
les formules du serveur. L'aperçu n'engage à rien : le serveur refait le calcul.

L'admin réutilise quelques écrans du jeu (simulateur d'expédition) par l'alias `@web`.

## 3. Trajet d'une action

Exemple : le joueur lance une expédition.

```
web   LaunchExpeditionDialog          écran : choix de la zone, de l'équipe, des Balls
        │  api('/api/expeditions', { method: 'POST', json })      lib/api.ts
        ▼
api   routes/game.ts                  1. valide l'entrée (schéma Zod de @poke/shared)
        │                             2. appelle le module de jeu
        ▼
      game/expeditions/start.ts       startExpedition()
        │   content.get()             contenu publié, en mémoire (ContentCache)
        │   playerTransaction()       transaction + verrou du joueur (game/tx.ts)
        │   checkTeam(), …            règles : fonctions pures de @poke/game-core
        ▼
      base                            ligne `expeditions` : zone, équipe, graine, version du contenu
        │
        ▼
web   refreshAfterExpeditionStart()   ne recharge que ce que l'action a changé (lib/queries/keys.ts)
```

Plus tard, `POST /api/expeditions/:id/claim` relit la ligne, appelle `resolveExpedition` de
`game-core` avec la graine et le contenu **de la version enregistrée au départ**, puis applique
le résultat (Pokémon capturés, butin, XP, Pokédex) dans une seule transaction.

Toutes les activités suivent ce schéma en trois temps : **lancer** (vérifier, réserver, tirer la
graine), **attendre** (rien ne tourne), **réclamer** (calculer, appliquer).

### Couches du serveur

| Couche         | Dossier              | Rôle                                                                  |
| -------------- | -------------------- | --------------------------------------------------------------------- |
| Démarrage      | `server.ts`          | Base, migrations, contenu initial, tâches de fond, écoute             |
| Application    | `app.ts`             | Assemble Fastify : erreurs, limites, supervision, routes              |
| Session        | `plugins/session.ts` | Qui appelle ? (`requireUser`, `requireAdmin`), suspension, rattrapage |
| Routes         | `routes/*.ts`        | Valider l'entrée, appeler un module de jeu, renvoyer un DTO           |
| Modules de jeu | `game/*.ts`          | Lire et écrire la base, appeler `game-core`, lever des `GameError`    |
| Règles         | `@poke/game-core`    | Décider (fonctions pures)                                             |

### Erreurs

- Un module de jeu refuse une action par `throw new GameError(statut, 'CODE')`
  (`game/errors.ts`). Le code est stable et vient du catalogue `packages/shared/src/errors.ts` :
  c'est lui que le jeu traduit en message (`GAME_ERRORS` dans `apps/web/src/lib/labels/errors.ts`), et
  le jeu ne compile pas si un code du catalogue n'a pas de message.
- Une entrée invalide (Zod) répond 400 `VALIDATION`.
- Les erreurs Postgres attendues sous charge sont traduites dans `app.ts` : doublon → 409
  `CONFLICT`, interblocage ou délai dépassé → 503 `BUSY` (le jeu réessaie seul ses lectures).
- Les compteurs de valeur (argent, objets, Bonbons, parcelles, Balls et baies réservées, niveau et
  XP) portent une contrainte `CHECK` en base (migration 0155). Une écriture qui les ferait passer
  sous zéro est un défaut du code : refusée (409 `INVALID_STATE`), la transaction annulée, et
  signalée dans « Santé de l'API » comme une erreur 5xx.
- Une erreur 500 ne renvoie jamais de détail interne : il est dans les journaux et dans
  l'admin (« Santé de l'API »).
- Une requête de plus de 500 ms est journalisée et gardée dans l'admin (« Santé de l'API »,
  « Dernières requêtes lentes ») avec ses requêtes SQL : leur nombre, le temps passé en base
  (attente d'un verrou comprise) et le texte de la plus lente, sans les valeurs des paramètres
  (`query-profile.ts`, `observeQueries` de `@poke/db`). Le tableau des routes en donne la moyenne
  par route.
- Un compte suspendu par la modération reçoit 403 `ACCOUNT_SUSPENDED` (fin et motif) à toute
  requête de jeu : le jeu affiche alors l'écran de suspension (`SuspendedPage`). L'état des
  comptes est relu en base au plus toutes les 30 s (`AccountStatusCache`, `game/moderation.ts`) :
  c'est aussi ce qui ferme le jeu à un compte supprimé dont le cookie de session est encore en
  cache.
- Un joueur signale un dresseur ou un message de sa guilde (`game/reports.ts`, table
  `player_reports`, avec une copie du message) ; l'admin les traite dans Modération →
  Signalements.

## 4. Le contenu du jeu

Tout ce qui se règle (équilibrage, régions, zones, dresseurs, quêtes, objets, butin, talents,
donjons, boutique, guildes, menu) est du **contenu**, pas du code.

- **Schémas** : `packages/content/src/schemas/` (Zod). C'est la définition de référence de
  chaque entité ; les types TypeScript en sont déduits.
- **Stockage** : en base, rattaché à une `content_version` (`packages/db/src/schema/content.ts`,
  `content-repo.ts`). Une seule version **publiée**, au plus un **brouillon**. Créer un brouillon
  copie la version publiée ; le publier archive l'ancienne.
- **Cohérence** : `packages/content/src/integrity/` vérifie les références croisées (une zone
  cite une région qui existe, un butin des objets qui existent…). Publier exige qu'il n'y ait
  aucune erreur. Les alertes signalent aussi ce que le jeu ignorerait sans rien dire : une
  condition qui attend un dresseur ou une quête désactivés, des dépendances en boucle (erreur),
  une météo figée, un objet de quête obtenu ailleurs que pendant sa quête, un Pokémon de collection
  introuvable. Une région entière désactivée est du contenu à venir : ce qui l'attend n'est pas
  signalé. Les alertes qui demandent les règles du jeu (un Pokémon d'évolution par objet dans une
  zone) sont dans `packages/game-core/src/rule-issues.ts` (`ruleIssues`) : `@poke/content` ne
  dépend pas de `game-core`. `loadContentWithIssues` (`@poke/db`) réunit les deux listes pour
  le tableau de bord ; elles ne contiennent que des alertes, jamais d'erreur bloquante.
- **Lecture** : `ContentCache` (`apps/api/src/content-cache.ts`) garde en mémoire la version
  publiée, transformée en `GameContext` (`createGameContext`, index par identifiant). Le jeu
  reçoit le même contenu par `GET /api/content` et construit le même `GameContext`.
- **Version figée** : une activité enregistre la version active à son départ et se résout avec
  elle, même si une autre version est publiée entre-temps.
- **Contenu jouable** : régions, zones, dresseurs et quêtes ont un drapeau `enabled`.
  `ContentCache.get()` est la vue des joueurs (désactivés retirés) ; `ContentCache.version(id)`
  reste complète, pour terminer ce qui a été lancé avant une désactivation.

### La base est la source de vérité

Le contenu vit en base et se modifie dans l'admin. Trois copies existent, à ne pas confondre :

| Où                           | Rôle                                                                 |
| ---------------------------- | -------------------------------------------------------------------- |
| Base de production           | **La vérité.** Modifiée par l'admin et par les migrations de contenu |
| `content/game-content.json`  | Instantané versionné dans Git : point de départ d'une base neuve     |
| `packages/content/src/seed/` | Contenu de test : tests automatiques, et base neuve sans instantané  |

En développement, l'API réécrit l'instantané au démarrage et à chaque publication. Une
migration de contenu ne remplace jamais tout : elle cible les champs à changer, pour ne pas
écraser les réglages faits dans l'admin (voir [RECETTES.md](RECETTES.md)).

## 5. Écritures sûres

Toute action d'un joueur qui écrit passe par `playerTransaction(db, userId, fn)`
(`apps/api/src/game/tx.ts`) :

- **verrou par joueur** pris en tête de transaction : les actions d'un même joueur passent l'une
  après l'autre, donc pas de course entre « vérifier » et « écrire » (double réclamation,
  Pokémon envoyé deux fois…) ;
- **réessai** automatique sur interblocage (3 essais), puis 503 `BUSY` : la fonction passée peut
  donc être appelée plusieurs fois et ne doit modifier que la base ;
- **`afterCommit`** : ce qui ne doit arriver qu'une fois la transaction validée (compteurs).

Les vérifications se font **dans** la transaction, jamais avant. Pour une guilde, le verrou du
joueur ne suffit pas (chef et officiers agissent sur les autres) : l'acteur verrouille aussi la
ligne de la guilde puis relit son rôle et la cible (`lockedMembership`,
`apps/api/src/game/guilds/common.ts`), et chaque écriture filtre sur la guilde.

`apps/api/test/platform/concurrency.test.ts` rejoue des actions simultanées sur un vrai
Postgres (en CI).

## 6. Rattrapage du temps écoulé

`PlayerSettler` (`apps/api/src/game/settle.ts`) est appelé avant chaque requête de jeu
(`requireUser`). Il rattrape ce qui s'est terminé pendant l'absence du joueur : combat (de dresseur ou d'arène) ou donjon
fini, places de pension ou du Laboratoire fermées, Balls des expéditions en cours. Il ne touche pas la
base tant qu'il n'y a rien à faire : la prochaine échéance de chaque joueur est gardée en mémoire.

Beaucoup d'états sont de plus calculés **à la lecture** plutôt qu'enregistrés : œufs pondus
(depuis l'heure du dépôt), baies mûres, soins terminés, météo d'une zone (tirage horaire
déterministe), cachette d'un Pokémon fuyard.

## 7. Temps et hasard

- **Horloge injectable** : `buildApp({ now })`. Aucun module de jeu n'appelle `new Date()`
  lui-même ; les tests font avancer le temps sans attendre.
- **Hasard à graine** : `createRng(seed)` (`game-core/rng.ts`). Aucun `Math.random()` dans les
  règles. `packages/game-core/src/golden.test.ts` garantit que rien ne change par accident : il
  compare l'empreinte de 800 résultats à celle enregistrée.

## 8. Côté jeu (`apps/web`)

- **Pas de routeur** : `App.tsx` aiguille selon l'état du joueur (non connecté → accueil ; pas
  de dresseur → création ; pas de starter → choix ; sinon le jeu). Dans le jeu, l'onglet affiché
  suit l'ancre de l'adresse (`#pc`, `#expeditions/<zone>`), gérée par `pages/HomePage.tsx` et
  sa coquille (`pages/home/` : menu, en-tête, pastilles, onglet affiché).
- **Écrans** : un dossier par domaine dans `features/` (expéditions, PC, combats, pension…), le
  commun dans `features/common/`. Chaque dossier a son `README.md` : ce que fait l'écran, ses
  fichiers, d'où viennent ses données et ce que font ses actions. Un écran long est découpé en
  un hook qui rend son « modèle » (`useXxxPage`) et des pièces qui le reçoivent.
- **Données** : TanStack Query. Clés, lectures et rechargements après action sont dans
  `lib/queries/`. Règle issue du plan de stabilité : après une action, on ne recharge que les
  données qu'elle a pu changer (`refreshAfter…`), jamais tout.
- **Appels** : `lib/api.ts` (`api()`), créé avec `@poke/client` (commun avec l'admin), qui gère
  délai maximal, erreurs typées (`ApiError`) et réessais des lectures ; le jeu y ajoute l'en-tête
  du profil de l'onglet et un compteur de requêtes en développement.
- **Textes** : en français, dans les composants ; les libellés partagés et les messages d'erreur
  dans `lib/labels/`.
- **Hors ligne et installation** : PWA écrite à la main (`public/sw.js`,
  `manifest.webmanifest`, `lib/pwa.ts`).

## 9. Côté admin (`apps/admin`)

Une page par entité de contenu (`pages/content/*`), construite sur `components/EntityPage.tsx`
(liste, formulaire, enregistrement dans le brouillon) ; les réglages enregistrés en un bloc dans
l'équilibrage (menu, Sac, bâtiments…) sur `components/SettingsPage.tsx`. Les outils
d'équilibrage (simulateur d'expédition, calculateur de PE, espèces par zone) calculent sur la
version de travail avec `game-core` ; « Espèces par zone » (`lib/zone-species.ts`) écrit aussi les
rencontres des zones, une zone entière à la fois. Le rôle et le second facteur sont vérifiés par
le serveur à chaque requête (`requireAdmin`) ; `AdminGate` ne fait qu'adapter l'affichage
(connexion, activation du second facteur, reconnexion). Chaque modification est inscrite au
journal (`packages/db/src/audit.ts`). La page « À faire » (`pages/TasksPage.tsx`, table
`admin_tasks`) garde ce qu'il reste à faire ou à surveiller, partagé entre administrateurs.

Le second facteur (greffon `twoFactor` de Better Auth, code TOTP ou code de secours) ne protège
d'origine que la connexion par mot de passe. La session porte donc une marque posée par le serveur
seul, `sessions.two_factor_verified`, vraie seulement si elle a été ouverte par une route du second
facteur (`databaseHooks` d'`apps/api/src/auth.ts`) : une connexion Google ou Discord n'ouvre pas
l'administration. Seul un administrateur peut activer le second facteur ; l'admin ne répond que
sur son domaine (`/api/admin/*` en 404 sur celui du jeu, `deploy/Caddyfile`).

## 10. Ce qui vit dans la mémoire du serveur

L'API tourne en **un seul processus**. Plusieurs choses en dépendent aujourd'hui ; les voici,
avec ce qu'il faudrait changer pour en lancer plusieurs (voir aussi [SURCHARGE.md](SURCHARGE.md)).

| En mémoire                                                    | Fichier                        | Avec plusieurs processus                           |
| ------------------------------------------------------------- | ------------------------------ | -------------------------------------------------- |
| Contenu publié (`ContentCache`)                               | `content-cache.ts`             | Prévenir les autres processus à chaque publication |
| Limites de requêtes (joueur, lectures lourdes, écritures, IP) | `rate-limit.ts`                | Compteurs partagés (Redis ou Postgres)             |
| État des comptes (suspendu, supprimé), 30 s                   | `game/moderation.ts`           | Rien : une suspension se voit au plus 30 s après   |
| Limites de l'authentification (Better Auth)                   | `auth.ts`                      | `rateLimit.storage: 'database'` ou Redis           |
| Délai entre deux notifications d'essai                        | `game/push.ts`                 | Rien de grave : un essai de plus par processus     |
| Échéances de rattrapage (`PlayerSettler`)                     | `game/settle.ts`               | Rien : un doublon de rattrapage est sans effet     |
| Supervision (requêtes, erreurs, durées, requêtes SQL)         | `monitoring.ts`                | Chiffres par processus, à agréger                  |
| Compteurs d'espèces, écrits toutes les 30 s                   | `game/capture-stats.ts`        | Rien : chaque processus écrit ses incréments       |
| Présence (`last_seen_at`, une fois par min.)                  | `plugins/session.ts`           | Rien : au pire une écriture de plus                |
| Tournée des notifications push                                | `jobs/push-notifier.ts`        | **Un seul** processus doit la lancer               |
| Distribution des coffres de guilde                            | `jobs/guild-rewards.ts`        | **Un seul** processus doit la lancer               |
| Purge des vieux messages de guilde                            | `jobs/guild-messages-purge.ts` | Sans risque, mais un seul suffit                   |

Les tâches de fond sont regroupées dans `apps/api/src/jobs/` et lancées par un seul `startJobs()`
au démarrage du serveur. Avec plusieurs processus, un seul garderait `BACKGROUND_JOBS` actif ; les
autres le mettraient à `0` et ne lanceraient que l'écriture de leurs compteurs d'espèces. C'est la
seule préparation faite : le reste du tableau est à traiter le jour où l'on en a besoin.

Le verrou par joueur, lui, est tenu par Postgres : il reste valable quel que soit le nombre de
processus.

## 11. Tests

| Quoi                              | Où                                              | Comment                                                 |
| --------------------------------- | ----------------------------------------------- | ------------------------------------------------------- |
| Règles du jeu                     | `packages/game-core/src/*.test.ts`              | Fonctions pures, contenu de test                        |
| Non-régression « à graine égale » | `game-core/src/golden.test.ts`                  | Empreintes de 800 résultats                             |
| Contenu et cohérence              | `packages/content/src/*.test.ts`                | Le contenu de test doit être valide et publiable        |
| API                               | `apps/api/test/**/*.test.ts`                    | Vraie application, PGlite en mémoire, horloge avancée   |
| Actions simultanées               | `apps/api/test/platform/concurrency.test.ts`    | Vrai Postgres (`TEST_DATABASE_URL`, en CI)              |
| Comptes et administration         | `apps/api/test/platform/auth-security.test.ts`  | Second facteur, e-mail, captcha, limites, secret        |
| Contrôles d'accès de chaque route | `apps/api/test/platform/route-security.test.ts` | Toutes les routes déclarées : session, admin, `ownerId` |
| Écrans du jeu                     | `apps/web/test/*.test.tsx`                      | jsdom contre la vraie API en mémoire                    |
| Pages de l'admin                  | `apps/admin/test/*.test.tsx`                    | Idem, avec un compte administrateur (second facteur)    |

La CI (`.github/workflows/ci.yml`) lance `pnpm audit` (échoue sur une faille élevée), lint, code mort (`knip`), format, types, tests avec
couverture (seuils minimaux dans les `vitest.config.ts` de `game-core`, `content` et `api`),
build, vérifie le poids du JavaScript chargé à l'ouverture du jeu et de l'admin
(`scripts/bundle-size.mjs`) et que leurs scripts en ligne sont autorisés par la politique de
contenu de `deploy/Caddyfile` (`scripts/csp-check.mjs`), puis que Caddy accepte ce fichier
(`caddy validate` dans l'image de l'étape `caddy` du `Dockerfile`). Une seconde tâche (`images`)
construit les images de production et les lance avec `docker-compose.prod.yml` et ses
restrictions (API en utilisateur `node`, lecture seule, aucune capacité Linux superflue), puis
appelle l'API à travers Caddy et vérifie ce que voient les moteurs de recherche (`robots.txt`,
`sitemap.xml`, 404, `www`). Une troisième (`secrets`) relit tout l'historique Git avec gitleaks.
Dependabot propose chaque semaine les mises à jour des dépendances et des actions (PR vers `dev`) ;
le reste de la routine de sécurité est dans [SECURITE.md](SECURITE.md). Un `push` sur `main` de ce dépôt dont la CI réussit déclenche le
déploiement ; une PR, même d'une branche nommée `main`, jamais.
