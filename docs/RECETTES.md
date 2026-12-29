# Recettes : comment ajouter ou changer quelque chose

Pas à pas pour les modifications courantes, avec les pièges déjà rencontrés. Lire d'abord
[ARCHITECTURE.md](ARCHITECTURE.md) ; les mots du jeu sont dans [GLOSSAIRE.md](GLOSSAIRE.md).

## Avant toute modification

```sh
pnpm lint          # ESLint (règles typées, frontières entre paquets, longueur des fonctions)
pnpm deadcode      # knip : exports, fichiers et dépendances inutilisés
pnpm format:check  # Prettier (pnpm format pour corriger)
pnpm typecheck
pnpm test          # tous les paquets ; les bases de test sont en mémoire
pnpm build         # le jeu et l'admin
```

La CI lance les mêmes commandes. Trois règles à ne jamais oublier :

1. **Un seul processus sur la base locale.** Sans Docker, la base est PGlite
   (`.data/pglite`), qu'un seul processus peut ouvrir. Tant que `pnpm dev` tourne, ne lancer ni
   seconde API, ni `pnpm db:migrate`, ni script qui ouvre cette base : elle serait corrompue.
   Pour essayer une migration, travailler sur une **copie** du dossier, faite API arrêtée.
2. **`pnpm dev` applique les migrations tout seul.** L'API redémarre à chaque fichier TypeScript
   enregistré et applique alors toute migration nouvelle. Un fichier de migration encore vide ou
   à moitié écrit peut donc être appliqué (voir « Migrations », plus bas).
3. **La base est la source de vérité du contenu.** Ne jamais écraser ce qui a été réglé dans
   l'admin (voir « Changer le contenu »).

## Ajouter une route d'API

1. **Contrat** dans `packages/shared` : schéma Zod de l'entrée (`…InputSchema`) et type de la
   réponse (`…Dto` ou `…Response`).
2. **Module de jeu** dans `apps/api/src/game/` : une fonction qui reçoit `db`, le contenu, le
   joueur et `now`, vérifie, écrit, et renvoie des lignes. Une action qui écrit passe par
   `playerTransaction(db, userId, async (tx) => { … })` : vérifications **et** écritures à
   l'intérieur, avec `tx`. Un refus : `throw new GameError(409, 'MON_CODE')`.
3. **Route** dans `apps/api/src/routes/` : valider (`schema.parse(request.body)`), appeler le
   module, renvoyer le DTO. Pas de requête SQL ni de règle de jeu dans la route.
4. **Code d'erreur** : ajouter chaque nouveau code à `PLAYER_ERROR_CODES`
   (`packages/shared/src/errors.ts`), puis son message à `GAME_ERRORS`
   (`apps/web/src/lib/labels/errors.ts`). `GameError` refuse un code hors catalogue, et le jeu ne
   compile pas tant que le message manque.
5. **Test** dans `apps/api/test/` : la vraie application sur une base en mémoire (modèle :
   `expeditions/game.test.ts`), avec l'horloge injectée pour faire passer le temps. Une route
   publique (sans session) s'ajoute à `PUBLIC_ROUTES` de `platform/route-security.test.ts`, une
   route à `:id` à `OWNED` (objet d'un joueur : un autre reçoit 404) ou à `NOT_OWNED` : ce test
   appelle toutes les routes et échoue sinon.
6. **Côté jeu** : la lecture (`useQuery`) et l'action (`useMutation`) dans `apps/web/src/lib/`,
   en ne rechargeant après l'action que les données qu'elle change (`refresh(queryClient, …)`).

Une règle de jeu (un calcul, une probabilité, une condition) ne s'écrit pas dans l'API : elle va
dans `packages/game-core`, en fonction pure avec son test, et l'API l'appelle.

Deux cas particuliers :

- **Une lecture qui parcourt beaucoup de lignes** (toute une collection, une recherche sans index,
  un classement) : l'ajouter à `HEAVY_READS` (`apps/api/src/rate-limit.ts`), qui lui donne son
  propre budget par joueur. Ne pas la déclarer avec `config.rateLimit` dans la route.
- **Une action de modération** (sur un autre joueur ou une guilde) : sous
  `/api/admin/moderation/*` (`routes/admin/moderation.ts`), journalisée par `logAdminAction` avec
  une action `moderation.…` et son libellé dans `AuditLogPage`. Si elle ferme l'accès d'un compte,
  invalider `accounts` (`AccountStatusCache`) pour que la suite des requêtes le voie tout de suite.

## Changer le schéma de la base

1. Modifier `packages/db/src/schema/*.ts`.
2. `pnpm db:generate` écrit la migration SQL dans `packages/db/drizzle/`.
3. La relire, puis redémarrer l'API (elle l'applique) ou lancer les tests.

Pièges :

- **Renommer une colonne** : `drizzle-kit` pose une question et échoue sans terminal interactif.
  Faire deux étapes : ajouter la nouvelle colonne (avec la copie des données dans la même
  migration), générer ; puis retirer l'ancienne, générer.
- **Données à reprendre** (un `UPDATE` qui remplit une nouvelle colonne) : le mettre dans une
  migration **à part**, créée avec `pnpm --filter @poke/db exec drizzle-kit generate --custom` et
  remplie **avant** de toucher un fichier TypeScript. Sinon `pnpm dev` applique la migration vide
  au premier enregistrement, et ne la rejouera plus.
- Si c'est arrivé : écrire une migration suivante **idempotente** qui refait le travail. On ne
  modifie jamais une migration déjà appliquée en production.
- **Nouveau compteur de valeur** (argent, stock, réserve) : lui donner sa contrainte
  ``check('<table>_<colonne>_nonnegative', sql`${t.colonne} >= 0`)`` dans le schéma, comme
  `inventory.quantity`. Une violation répond 409 `INVALID_STATE`, signalée dans « Santé de l'API ».
- **Nouvelle clé étrangère** (`.references(...)`) : lui donner son index dans le schéma, partiel
  si la colonne peut être nulle (``index('eggs_parent_a').on(t.parentAId).where(sql`… is not
null`)``). Postgres ne le crée pas : sans lui, chaque ligne supprimée dans la table visée fait
  parcourir toute la table qui la référence. Pour `pokemon`, `db-constraints.test.ts` le vérifie.

## Changer le contenu

Le contenu se règle d'abord **dans l'admin** (brouillon, puis publication) : aucune ligne de code.
Le code n'intervient que pour ajouter un champ, une entité, ou pousser un changement en production.

### Ajouter un champ à une entité existante

1. **Schéma** : `packages/content/src/schemas/`. Un champ ajouté doit rester lisible pour les
   anciennes versions du contenu : `.optional()` ou `.default(…)`.
2. **Table** : la colonne correspondante dans `packages/db/src/schema/content.ts` (même nom que le
   champ), puis `pnpm db:generate`.
3. **Valeurs** pour le contenu déjà en base : une migration de contenu **ciblée** (voir
   ci-dessous).
4. **Instantané** : ajouter le champ à `content/game-content.json`, avec les mêmes valeurs.
   L'API lit et valide ce fichier à chaque démarrage : un champ obligatoire absent la fait planter
   avant qu'elle ait pu le réécrire.
5. **Contenu de test** : `packages/content/src/seed/`, pour les tests et les bases neuves.
6. **Cohérence** : si le champ cite une autre entité, ou si une valeur peut le rendre sans effet
   (désactivé, jamais tiré, ignoré), la règle dans `packages/content/src/integrity/`, avec son
   cas dans `integrity.test.ts`. Une alerte qui a besoin des règles du jeu (évolutions…) va dans
   `packages/game-core/src/rule-issues.ts`, avec son test : une alerte seulement, elle ne bloque
   pas la publication.
7. **Admin** : le champ dans le formulaire de la page (`apps/admin/src/pages/content/`).

### Ajouter une entité de contenu

En plus des étapes ci-dessus : la table dans `versionedContentTables`
(`packages/db/src/schema/content.ts`, sinon elle n'est pas copiée dans les brouillons), l'entité
dans `entityDefs` (`packages/db/src/content-repo.ts`), sa route dans `ENTITY_ROUTES`
(`apps/api/src/routes/admin/content.ts`), son accès dans `GameContext`
(`packages/game-core/src/context.ts`), et sa page dans l'admin (ci-dessous).

### Ajouter une page d'édition dans l'admin

Deux modèles (détail dans `apps/admin/README.md`), à choisir selon la façon dont le contenu
s'enregistre :

**Une entité à la fois** (elle a sa collection et sa route `ENTITY_ROUTES`) : la page ne décrit
que son contenu, `EntityPage` fait le reste (liste, recherche, sélection, validation par le
schéma, alertes de cohérence, Créer / Enregistrer / Dupliquer / Supprimer). Modèle :
`pages/content/RegionsPage.tsx`.

1. Le segment d'URL de la collection dans `EntityCollection` (`apps/admin/src/lib/content.ts`), et
   le type d'entité des alertes dans `ContentEntityKind` (`packages/content/src/integrity/types.ts`).
2. La page dans `apps/admin/src/pages/content/` :

   ```tsx
   export function BadgesPage() {
     return (
       <EntityPage<Badge>
         title="Badges"
         description="…"
         collection="badges"
         entityKind="badge"
         schema={badgeSchema}
         list={(w) => w.content.badges}
         getKey={(b) => b.id}
         searchText={(b) => `${b.id} ${b.name}`}
         renderListItem={(b) => b.name}
         create={() => ({ id: '', name: '' })}
         renderForm={(p) => <BadgeForm {...p} />}
       />
     );
   }
   ```

   La fiche (`BadgeForm`) reçoit `EntityFormProps<Badge>` : la valeur, `onChange`, les erreurs
   du schéma par chemin, `isNew` (identifiant modifiable), `editable` (faux sur la version
   publiée), la version de travail. Les champs viennent de `components/forms/fields.tsx` et
   `pickers.tsx`. Une fiche de plus de 150 lignes se découpe en sections qui reçoivent les mêmes
   props (`<BadgeRewardsSection {...p} />`).

**Des réglages enregistrés en un bloc dans l'équilibrage** (`balance.…`) : la page se monte dans
`WithWorkingVersion` avec `key={w.version.id}`, tient son brouillon dans un hook (état initial
lu dans `working.content.balance`, `dirty`, validité, `useSaveBalance`, gestes `cancel` et
`submit`) et s'affiche dans `SettingsPage`, qui écrit l'en-tête, Annuler / Enregistrer, le
bandeau de version et l'erreur. Modèle : `pages/content/FacilitiesView.tsx`.

Dans les deux cas :

3. Le chemin dans `PAGES` (`apps/admin/src/routes.tsx`, chargée à la demande) et sa ligne dans
   la bonne catégorie du menu, `SECTION_GROUPS` (`apps/admin/src/sections.ts`).
4. Les tests de l'admin la couvrent sans modification : `pages.test.tsx` affiche chaque section,
   `forms.test.tsx` ouvre la première, la médiane et la dernière fiche de chaque liste.

### Migration de contenu

Pour qu'un changement de contenu arrive en production (dont la base a ses propres réglages) :

- **Cibler** : `UPDATE` des seuls champs voulus, `jsonb_set` pour un réglage d'équilibrage,
  `INSERT … ON CONFLICT DO NOTHING` pour un ajout. Jamais de remplacement de lignes entières,
  jamais de suppression d'une entité créée dans l'admin.
- Traiter **la version publiée et le brouillon** s'il y en a un.
- **Essayer sur une copie** de la base, deux fois de suite : la migration doit donner le même
  résultat à la seconde (idempotente), et le tableau de bord de l'admin ne doit signaler aucune
  alerte de cohérence.
- Mettre aussi à jour le contenu de test et vérifier le diff de `content/game-content.json`
  après le redémarrage de l'API.

### Vérifier un prix avant de le changer

Dans Claude Code, `/equilibrage` calcule avec `game-core` les gains par jour et le temps pour
s'offrir chaque article en Poké Dollars, en jetons et en Points Combat ; il essaie un prix sans rien
modifier (`--avec balance.casino.coinPrice=500`). Profils de joueur et cibles :
`.claude/skills/equilibrage/reglages.json`. Une nouvelle source ou dépense de monnaie s'ajoute à
`calculs.mjs` du même dossier, sinon le bilan l'ignore.

## Ajouter un onglet au jeu

1. `MENU_TABS` dans `packages/content/src/schemas/` (identifiant et libellé). Un onglet absent
   du menu réglé dans l'admin est ajouté à la fin automatiquement (`normalizeMenu`).
2. La page dans `apps/web/src/features/<domaine>/`, déclarée dans `features/pages.ts` et
   affichée par `HomePage.tsx`.
3. Sa condition de déblocage éventuelle : `balance.tabUnlocks`, réglable dans l'admin
   (Progression).
4. Le test `apps/web/test/tabs.test.tsx` couvre le nouvel onglet sans modification : il parcourt
   `MENU_TABS`.
5. Si la fonction apporte ses quêtes de guilde : un nouvel objectif dans `guildObjectiveSchema`,
   son onglet dans `GUILD_OBJECTIVE_TABS` (TypeScript l'exige), son avancée dans
   `guildObjectiveAmount` (`packages/game-core/src/guilds.ts`), puis des quêtes dont la condition
   (`unlock`) est celle de l'onglet : sinon le contrôle de cohérence alerte.

## Ajouter un effet d'objet ou de talent

Les effets sont des unions discriminées par `type`, dans `packages/content/src/schemas/`
(`itemEffectSchema`, effets et conditions des talents).

1. Ajouter la variante au schéma.
2. La traiter dans `packages/game-core` : objets dans le module de l'activité concernée, talents
   dans `abilities/` (et `dungeon/traits.ts` pour les effets de combat). ESLint
   (`switch-exhaustiveness-check`) signale chaque `switch` qui ne traite pas le nouveau cas.
3. Son éditeur dans l'admin (`ItemsPage.tsx`, `AbilityEffectEditor.tsx`) et son libellé dans le
   jeu (`apps/web/src/lib/labels/effects.ts`).
4. Un test de la règle dans `game-core`. Les tests « à graine égale » ne doivent **pas** bouger
   tant que le contenu de test n'utilise pas le nouvel effet.

## Changer une règle de jeu

1. Modifier la fonction dans `packages/game-core` et son test.
2. `pnpm --filter @poke/game-core test` : `golden.test.ts` échoue, c'est voulu. Lire les lignes
   qui ont changé (elles doivent correspondre à la règle modifiée, et à elle seule), puis
   réenregistrer : `pnpm --filter @poke/game-core exec vitest run -u`, dans le même commit.
3. Une activité déjà lancée se résout avec la **nouvelle** règle et l'**ancien** contenu : si
   c'est gênant, garder l'ancien comportement pour les anciennes lignes (exemple :
   `intervalGrowthMinutes`, `lootIntervalGrowthMinutes` et `xpShared` figés au départ d'une
   expédition).

## Ajouter une région

Le plus simple est de partir de la dernière ajoutée : `packages/content/src/seed/kalos.ts`
(région, zones, dresseurs), `seed/kalos-quests.ts` (quêtes, objets et dresseurs de quêtes, qui
reprennent les briques de `seed/quests.ts`) et sa migration `0233_kalos`, générée depuis le seed
et gardée par le contenu réel (`content/game-content.json`) : ajouts en `ON CONFLICT DO NOTHING`,
entités déjà en base mises à jour champ par champ, seulement si l'admin n'y a pas touché. Une
région, c'est : la région elle-même (ordre, starters, condition d'ouverture), ses zones et leurs
tables de butin (`seed/loot.ts`), ses dresseurs (Champions, paliers, Conseil 4), ses quêtes et
légendaires (zones de quête dans `QUEST_ZONE_STEPS`), ses badges (`badge-sprites.ts` et
`apps/web/public/badges/`), ses talents (`ability-proposals.ts`), les sprites de ses dresseurs et
de ses objets (`apps/api/sprites/`, vérifiés par `app.test.ts`). Un fossile n'a qu'un site de
fouilles en expédition : la zone dont la table du seed commence par `butin-fouilles` (4 %), aucune
autre (`zoneFossils` dans `seed/loot.ts`). Ses fossiles vont aussi aux souterrains, en **butin supplémentaire** d'une zone (`extraLoot`, condition
`regionUnlocked` de la région), jamais dans la table de la zone : les souterrains s'ouvrent avec
Sinnoh et donneraient ses Pokémon avant elle (modèle : `seed/underground.ts`, migration
`0216_unys_fossiles_zorua`, `0233_kalos`). Son lot de casino s'ajoute à `CASINO_REGION_PRIZES` (au prix de
Porygon, condition `regionUnlocked`), et toute sa lignée sort des zones d'expédition (Zorua et
Zoroark : migrations `0216` et `0217`). Ses Méga-Évolutions ont leur Méga-Gemme et leur donjon
(`MEGA_STONES` dans `seed/dungeons.ts`), ses starters leur place dans `STARTERS`. Les tests qui
listent les régions jouables, les zones et les quêtes du seed (`context.test.ts`,
`quests.test.ts`), et les instantanés « golden » (`integrity.golden.test.ts`, `golden.test.ts`)
sont à mettre à jour. Elle arrive désactivée (`enabled: false`) et s'active dans l'admin, ou
directement par la migration quand l'utilisateur le demande (de Hoenn à Kalos). Une suite à
surveiller après le déploiement va dans « À faire » (migration `0234_taches_kalos`).

Ses zones suivent les règles des Pokémon évolués (`seed/expedition-rules.ts`) : ni troisième
stade, ni Pokémon obtenu par évolution avec un objet ; une forme finale dans une seule zone de la
région, une forme intermédiaire dans deux au plus ; des poids bas pour les évolués (environ la
moitié de la forme de base, 2 au moins), et une partie des formes finales absente. Les évolutions
de bébés (Ronflex, Éoko…) comptent comme des formes de base. `seed.test.ts` vérifie toute région
qui a son propre fichier ; une région encore dans `seed/expansion.ts` en est exemptée jusqu'à ce
qu'elle en sorte. Les écarts voulus vont dans `EXPEDITION_RULE_EXCEPTIONS`, et seulement à la
demande de l'utilisateur.

Avant de durcir la condition d'ouverture d'une région existante : les joueurs qui y ont déjà
accès le gardent (table `opened_regions`).

## Ajouter une forme à obtenir par un objet tenu

Exemple : Primo-Kyogre (Orbe Bleu), les formes de Deoxys (Météorites), dans
`packages/content/src/seed/form-quests.ts` et la migration `0148_quetes_de_formes_contenu`.

1. **L'objet** : catégorie `formItem`, effet `formChange` vers la forme (ni Méga, qui passe par
   `megaEvolution`, ni régionale), invendable. Le PC le propose de lui-même sur la fiche de
   l'espèce (`formItemOptions`) ; la Méga-Évolution et l'objet de forme partagent les routes
   `/api/pokemon/:id/mega` et la colonne `pokemon.mega_stone`.
2. **La quête** qui le donne : `kind: 'form'` (section « Quêtes de formes » de l'onglet), une
   étape qui demande le Pokémon dans l'équipe (`speciesIds`) pour que le joueur l'ait capturé, un
   dresseur de quête (`trainer.questId`) en dernière étape, l'objet dans `rewards.items`.
3. Seules les formes Méga comptent dans la limite d'une Méga par équipe (`isMegaForm`) ; une
   Primo-Résurgence prend le talent de sa forme (`usesFormAbility`), les autres formes gardent
   celui du Pokémon.

## Ajouter un objet tenu à bonus

Exemple : les objets de type, la Vive Griffe ou l'Œuf Chance, dans
`packages/content/src/seed/held-items.ts` et la migration `0166_objets_tenus_contenu` ; les Restes
(un objet seul, migration `0179_restes`).

1. **L'objet** : catégorie `heldItem`, effet `heldBonus` avec le genre de bonus et sa valeur au
   niveau maximal (`attackType` pour un bonus de dégâts d'un type : seuls les Pokémon de ce type
   pourront le tenir, `canHoldItem`). Il se propose de lui-même sur la fiche du PC et dans la
   rubrique « Objets tenus » du Sac ; ses niveaux suivent
   `balance.heldItems.upgradeCosts`, communs à tous les objets.
2. **Sa source** : une table de butin (aujourd'hui `butin-souterrains-profondeurs` pour un objet de type,
   `butin-souterrains-cavernes-oubliees` pour un autre), dans le seed et
   dans la migration (`UPDATE` qui ajoute les entrées absentes, sans remplacer la table).
3. **Un nouveau genre de bonus** demande du code : la valeur dans `HELD_BONUS_KINDS`
   (`content/schemas/items.ts`), son effet dans `game-core/held-items.ts` (combat : `withHeldItem` ;
   ailleurs, une fonction appelée au résultat, comme `heldXpGain`), son libellé dans
   `heldBonusText` (jeu) et `HELD_BONUS_LABELS` (admin), et un test. Un effet dans le temps du
   combat (Restes : `held.regen`) se programme dans `Combat` et `simulateDungeon`, avec son
   événement (`kind: 'held'`) et sa bulle (`ItemPopup`) ; vérifier que `golden.test.ts` ne bouge
   pas (un combat enregistré sans l'objet doit se rejouer à l'identique).
4. **Une Plaque** (type donné à Arceus, Multi-Type ; les 17 sont dans `plateItems` du seed et la
   migration 0168) : l'effet `heldBonus` du type, plus l'effet `typeChange` du même type. Seul
   Arceus peut la tenir (`canHoldItem`) ; le talent `multitype` a la brique `heldItemType` (0167) :
   le PC fixe seul la forme du type (`applyHeldTypeForm`) quand l'objet est donné ou repris, et la
   Cohérence compte la forme comme trouvable dès que la Plaque a une source (les 17 sont dans la
   table `butin-souterrains-strates`, 0174). Son image se télécharge avec `pnpm sprites:download`
   (vérifiée par `app.test.ts`).

## Ajouter une zone aux souterrains

Une zone se range sur un palier ; un palier à plusieurs zones en fait choisir une au départ de
chaque fouille (les Galeries ou la Grotte Cristalline au palier 1 ; les Profondeurs, les Cavernes
Oubliées ou le Laboratoire de Charon au palier 2 ; le Cœur de la Terre, la Faille Magmatique, les
Strates Originelles ou l'Atelier Plasma au palier 3). Artefacts et fossiles n'ont pas de zone à eux : un nouveau se
range dans `MIXED` (`seed/underground.ts`), dans une zone ouverte à tous du palier qui convient à
son prix ou à sa rareté. Rien à coder :

1. **Sa table de butin**, dans le seed (`seed/underground.ts`) et la migration.
2. **La zone** dans `balance.underground.tiers`, avec son palier (`level`) et la durée d'entrée de
   ce palier (`minMinutes`, la même pour toutes ses zones ; un nouveau palier commence après le
   précédent) et, s'il le faut, une condition `unlock` (une quête : `questCompleted`). Elle se met
   après les zones de son palier : la première reste celle par défaut. Par migration, elle s'ajoute
   au tableau sans toucher aux autres zones (modèles 0174, et 0181, qui la range après les zones
   de son palier et reprend leur durée d'entrée). Dans l'admin (Souterrains), changer la
   durée d'une zone la change pour tout son palier.

Le jeu la propose dès qu'elle existe : sa case de la barre défile verticalement entre les zones du
palier, fermée (🔒, avec sa condition) tant que sa condition manque ; le serveur la refuse si elle
n'est pas ouverte (`INVALID_DIG_ROUTE`) et la fouille garde son parcours (`underground_digs.route`).

## Mettre en production

Le détail est dans [MISE-A-JOUR.md](MISE-A-JOUR.md). En bref :

1. Le travail se fait sur la branche `dev`. Un `push` sur `dev` ne déploie rien.
2. Une _pull request_ `dev` → `main` lance la CI.
3. Fusionner déploie : la CI de `main`, puis l'action « Déploiement », qui sauvegarde la base,
   met le code à jour et redémarre. Les migrations s'appliquent au démarrage de l'API.
4. Ce qui reste à faire ou à surveiller après le déploiement (vérifier un écran, recaler un
   réglage dans une semaine…) arrive dans la page « À faire » de l'admin par une migration de
   données livrée avec la mise à jour, comme la `0156` :
   - `drizzle-kit generate --custom --name taches_<sujet>` dans `packages/db`, rempli tout de
     suite (sous `pnpm dev`, une migration vide serait appliquée au prochain enregistrement) ;
   - `INSERT INTO "admin_tasks" ("kind", "title", "details", "due_on") VALUES …` : `todo` ou
     `watch`, apostrophes typographiques (’) pour ne pas échapper, `due_on` au format
     `'AAAA-MM-JJ'` ou `NULL` ;
   - le détail dit d'où vient la tâche (« Mise en production du 24 novembre, PR #28 »).

   Une migration ne s'applique qu'une fois : une tâche supprimée dans l'admin ne revient pas. Ce
   qui doit être fait **avant** la fusion (`.env`, vérification en base) ne peut pas passer par là :
   il va dans la liste à cocher de la PR.

### Le journal des nouveautés

À chaque changement visible par les joueurs, une ligne dans `RELEASES`
(`apps/web/src/pages/releases.ts`) :

- une entrée par mise en production ; tant que l'entrée du haut n'est pas sur `main`, on la
  complète, sinon on en crée une nouvelle en tête ;
- **on ne modifie jamais une entrée déjà en production**, même pour la corriger ;
- ton du jeu (tutoiement), sans détail technique ; rien sur l'admin ni sur les changements
  internes ;
- la date de l'entrée est mise au jour de la fusion, juste avant celle-ci.

### Les captures de l'écran d'accueil

`apps/web/src/assets/presentation/` : carte d'une expédition, arène d'un combat, quatre rangées du
Pokédex et une pension, en clair et en sombre (`-light`, `-dark`), WebP au double de la taille
affichée. Chaque capture est découpée exactement sur le cadre de l'élément, coins transparents,
sans rien couper à l'intérieur. À refaire quand un de ces écrans change beaucoup d'aspect : avec un
compte de démonstration (jamais celui d'un joueur), même nom de fichier, moins de 100 Ko chacune ;
si les dimensions changent, les reporter dans `size` (`pages/auth/GamePresentation.tsx`). Le nombre
de Pokémon et les régions affichés au-dessus du Pokédex viennent du contenu publié (`world` de
`/api/config`) : rien à faire quand une région s'ouvre.

### L'aperçu des liens partagés

Discord, WhatsApp et les autres lisent les balises `og:` d'`apps/web/index.html` et l'image
`apps/web/public/share.png` (1200 × 630, moins de 300 Ko). Ils gardent l'aperçu en mémoire : pour
montrer une nouvelle image, lui donner un nouveau nom et le reporter dans `og:image`.

### Une page avec sa propre adresse, et le référencement

Les onglets du jeu sont des ancres (`#pokedex`), que les moteurs de recherche ne voient pas. Une
page qui a sa propre adresse (`/confidentialite`) se déclare dans `SITE_PAGES`
(`apps/web/src/lib/site-pages.ts`) : titre (60 caractères au plus), description (160), `indexed`.

- Le build en tire un fichier HTML par page, `sitemap.xml` et `404.html`
  (`apps/web/site-pages-plugin.ts`) ; `App.tsx` l'affiche d'après son adresse. **Une page oubliée
  dans `SITE_PAGES` marche en développement mais répond 404 en production.**
- Le titre et la description de l'accueil sont aussi écrits dans `apps/web/index.html` (un test
  vérifie qu'ils sont les mêmes que `HOME_PAGE`), avec un résumé du jeu dans `<noscript>`, lu par
  les robots qui n'exécutent pas JavaScript : le garder fidèle à l'écran d'accueil.
- `apps/web/public/robots.txt` ne doit jamais bloquer `/api/` : l'accueil l'appelle pour
  s'afficher.

## Quand le navigateur n'affiche pas la modification

Après plusieurs enregistrements rapprochés, Vite peut servir une ancienne version d'un fichier.
Comparer ce qu'il sert (`curl localhost:5173/src/…`) au fichier sur le disque ; ré-enregistrer le
fichier suffit à le relancer.
