# Sécurité : modèle de menace, règles et routine d'audit

Ce qui protège le jeu, ce que la CI vérifie seule, et ce qu'on relit à chaque mise en production.
L'audit complet du 23 novembre 2026 et ses corrections sont dans
[plans/PLAN-SECURITE.md](plans/PLAN-SECURITE.md) (constats S1 à S17) ; ce fichier en garde ce qui
sert à chaque mise à jour.

## 1. Modèle de menace

**Le dépôt est public.** Code, règles, constantes, contenu (`content/game-content.json`) et
configuration du serveur sont lisibles par tous : rien ne repose sur le secret du code. Seuls
restent secrets le `.env` de production, les clés (SSH, `age`, VAPID) et la base.

| Qui                                   | Ce qu'il peut faire                                       | Ce qui l'arrête                                                                                          |
| ------------------------------------- | --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Visiteur sans compte, robot           | Appeler toutes les routes, créer des comptes en masse     | Session exigée partout sauf la liste publique ; e-mail vérifié ; limites de Better Auth et par IP        |
| Joueur connecté (avec un script)      | Envoyer n'importe quelle requête, en rafale, en parallèle | Validation Zod, `ownerId` partout, `playerTransaction`, le serveur recalcule tout, budgets de débit      |
| Joueur malveillant envers les autres  | Noms trompeurs, discussion abusive, signalements en série | Noms réservés, modération, signalements limités, débit de la discussion, liste blanche Web Push          |
| Voleur du mot de passe d'un admin     | Tout l'admin                                              | Second facteur exigé à chaque requête de l'admin                                                         |
| Dépendance ou action GitHub piégée    | Code exécuté dans la CI ou en production                  | `pnpm audit` et gitleaks en CI, Dependabot, actions épinglées par empreinte, déploiement limité à `main` |
| Faille d'exécution de code dans l'API | Lire la base, modifier le code servi                      | Conteneur sans root, en lecture seule, sans capacités ; Postgres non exposé                              |
| Accès au stockage des sauvegardes     | Lire e-mails et empreintes de mots de passe               | Copies distantes chiffrées par `age`, clé privée hors du VPS                                             |

Risques acceptés (graine du combat en temps réel connue du jeu, heure locale fournie par le jeu,
profils secondaires de la bêta) : voir la fin de la section 2 du plan.

## 2. Règles

Elles sont aussi dans `CLAUDE.md` ; la CI en vérifie une partie (section 3).

- **Le serveur décide** : le jeu n'envoie que des intentions, tout résultat est recalculé à partir
  de la graine enregistrée (`crypto.randomInt`), jamais repris du client.
- **Toute route exige une session**, sauf la liste publique de
  `apps/api/test/platform/route-security.test.ts` (`PUBLIC_ROUTES`) : une nouvelle route publique
  s'y ajoute, avec la raison. Les routes de l'admin sont sous `/api/admin/*` (rôle, second
  facteur).
- **Un objet se cherche avec son propriétaire** (`ownerId` dans le `where`, pas après) : un
  identifiant d'un autre joueur répond 404, comme un identifiant inconnu. Une nouvelle route à
  `:id` se classe dans `OWNED` ou `NOT_OWNED` du même test.
- **Toute action qui écrit passe par `playerTransaction`**, vérifications comprises ; dans une
  guilde, rôles et cibles se lisent après `lockedMembership`.
- **Une adresse fournie par un joueur n'est jamais appelée par le serveur sans liste blanche**
  (`isAllowedPushEndpoint`, `apps/api/src/game/push.ts`).
- **Entrées bornées** : chaque corps et paramètre passe par un schéma Zod (tableaux plafonnés,
  entiers bornés, UUID, slugs). Aucune requête SQL écrite à la main avec une valeur du client
  (`sql.raw` interdit), recherches `LIKE` échappées.
- **Rien d'interne dans une réponse** : une erreur 500 répond `INTERNAL` ; aucune adresse e-mail
  dans ce qu'un joueur voit d'un autre.
- **Compteurs ≥ 0 en base** (`CHECK`) ; une violation est un défaut du code (409 `INVALID_STATE`).
- **Actions sur un autre joueur** sous `/api/admin/moderation/*`, journalisées ; lectures lourdes
  dans `HEAVY_READS`.
- **Pas de secret dans Git** : `.env` et `.data/` sont ignorés ; un secret publié par erreur se
  **révoque** (nouvelle clé), le retirer de l'historique ne suffit pas (dépôt public, copies).
- **Pas de nouveau script en ligne, d'`eval` ni de ressource d'un autre site** sans adapter la
  CSP (`deploy/Caddyfile`).

## 3. Ce que la CI vérifie seule

| Vérification                      | Où                                                              | Ce qu'elle attrape                                                      |
| --------------------------------- | --------------------------------------------------------------- | ----------------------------------------------------------------------- |
| `pnpm audit --audit-level high`   | `ci.yml`, tâche `check`                                         | Faille connue élevée ou critique dans une dépendance                    |
| gitleaks (tout l'historique)      | `ci.yml`, tâche `secrets`                                       | Clé, jeton ou mot de passe commité                                      |
| Contrôles d'accès de chaque route | `apps/api/test/platform/route-security.test.ts`                 | Route sans session, route d'admin ouverte, objet d'un autre joueur      |
| Comptes et administration         | `apps/api/test/platform/auth-security.test.ts`                  | Second facteur, e-mail vérifié, captcha, limites, secret de production  |
| Modération, discussion            | `platform/moderation.test.ts`, `progression/guild-chat.test.ts` | Suspension, renommage, débit et purge de la discussion                  |
| Signalements                      | `platform/reports.test.ts`                                      | Message d'une autre guilde, doublon, soi-même, plus de 10 par 24 h      |
| Liste blanche Web Push            | `platform/push.test.ts`                                         | Adresse de notification hors des services connus                        |
| Garde-fous de la base             | `platform/db-constraints.test.ts`                               | Solde ou quantité sous zéro                                             |
| Actions simultanées               | `platform/concurrency.test.ts` (vrai Postgres)                  | Double dépense, double réclamation, interblocages                       |
| Scripts en ligne autorisés        | `scripts/csp-check.mjs`                                         | Script modifié sans nouvelle empreinte dans la CSP                      |
| Caddyfile valide                  | `caddy validate`                                                | En-têtes de sécurité perdus à cause d'un serveur web qui ne démarre pas |
| Conteneurs restreints             | `ci.yml`, tâche `images`                                        | API qui tournerait en root ou pourrait réécrire son code                |

Dependabot (`.github/dependabot.yml`) ouvre chaque lundi une PR groupée vers `dev` pour les
dépendances npm et les actions GitHub ; chaque version majeure a sa propre PR. Les alertes de
sécurité de GitHub (Settings → Code security) ouvrent leurs PR vers `main` : refaire la mise à
jour sur `dev` plutôt que les fusionner telles quelles (fusionner sur `main` déploie).

**Une faille acceptée** (dépendance de développement sans correctif, sans effet en production) se
note dans `pnpm.auditConfig.ignoreGhsas` (`package.json`) et dans le journal ci-dessous, avec la
raison et la date de réexamen. **Un faux positif de gitleaks** s'ajoute à `.gitleaksignore` (son
empreinte, affichée dans le journal de la tâche).

## 4. À chaque mise en production (`dev` → `main`)

1. `/security-review` dans Claude Code sur l'écart avec `main` (`git diff main...dev`) ; corriger
   ou noter chaque constat.
2. `pnpm audit` (toutes les dépendances : l'image de production installe aussi celles de
   développement) ; une faille moyenne se corrige si un correctif existe.
3. Relire la liste ci-dessous pour ce que l'écart touche :
   - nouvelle route : session ou liste publique, `ownerId` dans la recherche, `playerTransaction`
     si elle écrit, `HEAVY_READS` si elle parcourt beaucoup de lignes, schéma Zod borné ;
   - nouvelle route d'admin agissant sur un joueur : `/api/admin/moderation/*`, journalisée ;
   - texte libre d'un joueur (nom, message) : longueur bornée, noms réservés, modérable, affiché
     en texte (jamais en HTML) ;
   - adresse ou fichier fourni par un joueur : liste blanche, jamais appelé ou lu tel quel ;
   - nouveau compteur (argent, stock) : son `CHECK (… >= 0)` dans la migration ;
   - nouvelle variable d'environnement secrète : dans `.env.production.example` sans valeur,
     validée par `loadEnv` ;
   - nouveau script dans une page, nouveau domaine appelé par le jeu : CSP de `deploy/Caddyfile` ;
   - changement de `Dockerfile`, `docker-compose.prod.yml` ou des workflows : droits minimaux
     gardés (pas de root, `permissions: contents: read`, actions épinglées par empreinte).
4. Une ligne dans le journal des audits (section 5) : date, version (commit de `dev`), constats.
5. Les suites (constat à durcir, vérification à refaire, réglage à recaler) dans la page
   « À faire » de l'admin, datées si besoin.

## 5. Journal des audits

| Date         | Version                   | Constats                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ------------ | ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 23 nov. 2026 | `de864a6`                 | Audit complet : 17 constats (S1 à S17), corrigés par les phases 1 à 5 du plan.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| 24 nov. 2026 | `c98e515`                 | Phase 5. `pnpm audit` : `sharp` 0.34.3 (3 failles élevées, installé dans l'image de production pour `pnpm sprites:download`) passé en 0.35.5 ; restent 2 failles moyennes d'outils de développement jamais lancés en production (`esbuild` sous `drizzle-kit`, `minimatch` sous `eslint`). gitleaks : historique propre (126 commits). Test des routes : `GET /api/content` public exprès (contenu déjà dans le dépôt) ; rien d'autre d'ouvert.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| 24 nov. 2026 | `f7cd875` (PR #28)        | Première routine de mise en production : `/security-review` sur tout l'écart `main...dev` (phases 1 à 5), aucun constat au-dessus du seuil. À durcir : une session admin ouverte sans second facteur (antérieure à l'activation, ou Google/Discord, absents en production), plus le mot de passe, peut relire le secret TOTP ou réenrôler le compte (`get-totp-uri`, `disable`, `generate-backup-codes` de Better Auth) ; à refuser sans `twoFactorVerified`. CI : `check`, `secrets` et `images` vertes au premier lancement.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| 24 nov. 2026 | `79f8e16`                 | Page « À faire » de l’admin et `setup-node` 7.1.0 (Dependabot). Routes sous `/api/admin/tasks` (rôle et second facteur, couvertes par `route-security.test.ts`), entrées validées par Zod, texte affiché par React : aucun constat. `pnpm audit` : rien d’élevé, les 2 failles moyennes connues.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| 4 déc. 2026  | `71aaaf1` (PR dev → main) | Sinnoh, souterrains, objets tenus, Musée (et sa vue Vitrine), signalements, invocations, mises à jour de dépendances. `/security-review` sur tout l'écart `main...dev` : aucun constat. Nouvelles routes derrière la session, paramètres et corps validés par Zod bornés, recherches par `ownerId`, écritures dans `playerTransaction` (retraits conditionnels du sac et du stock d'objets tenus), signalements bornés (500 caractères, motif énuméré) et traités sous `/api/admin/moderation/*`, journalisés ; `CHECK (quantity >= 0)` sur `held_item_stock`. `pnpm audit` : `cross-spawn` (critique, via ESLint) passé en 7.1.2 ; reste la faille moyenne connue (`esbuild` sous `drizzle-kit`). Dependabot : web-push 4 (imports nommés), postgres 4, groupe « mineures » (PGlite gardé en 0.5) ; `@types/node` 26 refusé (Node 24 en production).                                                                                                                                                                                               |
| 11 déc. 2026 | `a047bae` (PR dev → main) | Casino, retour des fouilles, bâtiments des régions, index des clés étrangères vers `pokemon`, requêtes SQL des requêtes lentes, Fiche Dresseur allégée. `/security-review` sur tout l'écart `main...dev` : aucun constat. Routes du casino derrière la session, entrées bornées par Zod (mise parmi celles du contenu), onglet et conditions des lots vérifiés par le serveur, tirage côté serveur (`crypto.randomInt`), débits conditionnels dans `playerTransaction`, jetons de bienvenue une seule fois (`casino_opened_at`), `CHECK (casino_coins >= 0)`. Requêtes SQL profilées sans leurs valeurs, visibles seulement dans `/api/admin/metrics` ; `GET /api/trainer-card/featured` ne renvoie que la vitrine du joueur connecté. `pnpm audit` : rien d'élevé, la faille moyenne connue (`esbuild` sous `drizzle-kit`).                                                                                                                                                                                                                        |
| 11 déc. 2026 | `0ec7a8c` (PR dev → main) | Porygon, Qulbutoké, Kecleon et Motisma retirés des expéditions (lots du casino seulement). Écart `main...dev` relu : contenu, migration 0213 sans entrée de joueur (valeurs fixes), source « casino » dans le Wiki et le Pokédex affichée par React ; aucune route, aucun compteur, rien côté CSP ou déploiement : aucun constat. `pnpm audit` : la faille moyenne connue (`esbuild` sous `drizzle-kit`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| 18 déc. 2026 | `6ec0aa2` (PR dev → main) | Unys, Arènes des joueurs, boutique « Combat » (Points Combat), formes de combat, équipes dans le PC, outils de test ouverts aux profils secondaires des admins. `/security-review` sur tout l'écart `main...dev` : aucun constat. Routes des arènes derrière la session (`/api/arenas/battles/:id` dans `OWNED`, défi d'une arène dans `NOT_OWNED`), équipe du champion jamais renvoyée avant le combat, sa propre arène refusée, Pokémon cherchés par `ownerId` et réservés (`pokemonActivities`), délais vérifiés dans `playerTransaction` avec un index unique partiel, résultat recalculé côté serveur depuis la graine, réclamation par `UPDATE … WHERE claimed_at IS NULL`, débit conditionnel des Points Combat, `CHECK (… >= 0)` sur `battle_points` et les deux renommées. Sous le seuil : Points Combat gagnables contre ses propres profils secondaires (voulu, à surveiller : tâche 0232) ; `requireTestRole` répond 403 au lieu de 404 pour un compte inconnu. `pnpm audit` : la faille moyenne connue (`esbuild` sous `drizzle-kit`). |
| 18 déc. 2026 | `a6a59a4` (PR dev → main) | Correctif : articles en Points Combat cachés tant que l'onglet des arènes est fermé (`shopEntryStatus`). `/security-review` sur l'écart `main...dev` : aucun constat ; le changement ne fait que restreindre (achat refusé en 403 `ENTRY_LOCKED` avant tout débit, progression lue en base), aucune route ni entrée nouvelle. `pnpm audit` : la faille moyenne connue (`esbuild` sous `drizzle-kit`).                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| 29 déc. 2026 | `7d68f11` (PR dev → main) | Kalos, Exagide en combat, nouvel accueil sans session, refonte des expéditions, référencement (une page HTML par adresse, vraies 404, `www`). `/security-review` sur tout l'écart `main...dev` : aucun constat. Aucune route nouvelle ; `GET /api/config` (publique) donne en plus les noms des régions activées et leur nombre d'espèces, déjà dans `/api/content`. Méga-Évolution des femelles : Pokémon cherché par `ownerId` dans `playerTransaction`, forme choisie par le serveur, un objet pris pour un objet rendu. Formulaire de connexion déplacé : second facteur, captcha et réponse neutre du mot de passe oublié gardés. Caddy : `/api/admin/*` toujours en 404 sur le domaine du jeu, en-têtes de sécurité présents sur la page 404, `www` ne fait que rediriger vers un domaine fixe ; aucun nouveau script en ligne. Migrations 0233 à 0241 : contenu, réglages et tâches seulement. `pnpm audit` : la faille moyenne connue (`esbuild` sous `drizzle-kit`).                                                                       |
