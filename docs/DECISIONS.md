# Décisions : pourquoi c'est fait ainsi

Les choix qui structurent le projet, avec leur raison et ce qu'ils coûtent. À relire avant de
vouloir en changer un : la plupart répondent à un problème déjà rencontré.

## Le serveur décide, la graine fait foi

**Choix.** Aucun résultat n'est calculé par le navigateur. Chaque activité enregistre une graine
au lancement ; le résultat est calculé à la réclamation par une fonction pure de `game-core`.

**Pourquoi.** Impossible de tricher en modifiant le jeu dans son navigateur ; un résultat
contesté se rejoue à l'identique ; les règles se testent sans base ni réseau.

**Prix.** Une activité en cours se résout avec le code du jour de la réclamation. Changer une
règle demande donc de penser aux activités déjà lancées (voir « Changer une règle » dans
[RECETTES.md](RECETTES.md)).

## Le contenu est en base, versionné, et c'est la base qui fait foi

**Choix.** Zones, dresseurs, objets, équilibrage… sont des données éditées dans l'admin, pas du
code. Un brouillon se prépare puis se publie d'un coup ; les anciennes versions sont gardées.

**Pourquoi.** Régler le jeu sans déployer ; revenir en arrière ; terminer une expédition avec le
contenu de son départ.

**Prix.** Trois copies du contenu coexistent (base, instantané `game-content.json`, contenu de
test) et il faut savoir laquelle fait foi : **la base**. Toute migration de contenu doit être
ciblée pour ne pas écraser les réglages de l'admin, en local comme en production.

## Pas de tâche de fond par joueur : on rattrape à la requête

**Choix.** Rien ne s'exécute pour un joueur absent. Les états qui dépendent du temps sont
calculés à la lecture, ou rattrapés par `PlayerSettler` à sa requête suivante.

**Pourquoi.** Aucune file de tâches à exploiter, aucune charge pour les joueurs inactifs, et un
serveur qui redémarre sans rien perdre.

**Prix.** Chaque lecture doit penser « et si le temps a passé ? ». Les deux seules tâches de
fond (notifications push, coffres de guilde) sont globales, pas par joueur.

## Un verrou par joueur pour toutes ses écritures

**Choix.** `playerTransaction` prend un verrou Postgres au nom du joueur en tête de chaque
transaction d'action.

**Pourquoi.** Deux clics rapprochés, ou deux onglets, donnaient des doubles réclamations et des
Pokémon envoyés deux fois. Un joueur agit à vitesse humaine : faire passer ses actions l'une
après l'autre ne coûte rien et supprime toute cette famille de bugs.

**Prix.** Une action qui touche deux joueurs (guildes) doit verrouiller les deux, toujours dans
le même ordre (`lockPlayers` s'en charge).

## PGlite en développement, Postgres en production

**Choix.** Sans `DATABASE_URL`, l'API utilise PGlite, un Postgres embarqué dans un dossier.

**Pourquoi.** Développer et tester sans Docker ; des tests qui partent d'une base neuve en
mémoire en quelques secondes.

**Prix.** PGlite n'accepte qu'un processus et qu'une connexion : jamais deux programmes sur
`.data/pglite`, et les tests d'actions simultanées exigent un vrai Postgres (en CI).

**Version de PGlite** (4 déc. 2026). PGlite reste en 0.5 (PostgreSQL 18), par une surcharge dans
`pnpm-workspace.yaml`, et Dependabot ne propose plus ses versions mineures : la 0.6 embarque
PostgreSQL 19 et n'ouvre pas une base créée en 0.5 (essayé sur une copie de `.data/pglite`). Pour
passer en 0.6 un jour : exporter la base locale avec la 0.5 (`pg_dump` ou `dumpDataDir`), monter la
version, recharger dans un dossier neuf.

## Un seul processus d'API

**Choix.** La production fait tourner une API, une base, un serveur web, sur une seule machine.

**Pourquoi.** Suffisant pour la taille du jeu, et bien plus simple à exploiter.

**Prix.** Plusieurs états vivent dans la mémoire du processus (cache du contenu, limite de
requêtes, supervision, tâches de fond). La liste et ce qu'il faudrait changer sont dans
[ARCHITECTURE.md](ARCHITECTURE.md), section 10, et dans [SURCHARGE.md](SURCHARGE.md).

## L'API tourne en TypeScript, sans étape de compilation

**Choix.** L'API est lancée par `tsx`, en développement comme en production. Les paquets
internes exportent directement leurs sources (`"exports": "./src/index.ts"`).

**Pourquoi.** Aucune chaîne de compilation à maintenir entre les paquets ; ce qui tourne en
production est ce qui a été testé.

**Prix.** Quelques secondes de démarrage en plus et la mémoire de `tsx`
([SURCHARGE.md](SURCHARGE.md), 2.2).

## Pas de routeur dans le jeu

**Choix.** Le jeu affiche un écran selon l'état du joueur, puis un onglet selon l'ancre de
l'adresse (`#pc`). L'admin, lui, utilise React Router.

**Pourquoi.** Le jeu est un seul écran à onglets : l'ancre suffit, se partage et survit au
rechargement.

**Prix.** La logique d'onglets (verrouillage, repli, pastilles) est concentrée dans `HomePage`.

## Recharger peu, et seulement ce qui a changé

**Choix.** Les données restent fraîches 30 s ; après une action, on ne recharge que les clés
qu'elle a pu modifier ; la liste des Pokémon et le contenu utilisent un ETag.

**Pourquoi.** Le jeu envoyait une dizaine de requêtes par geste et finissait par se faire
refuser par la limite de requêtes (voir [plans/PLAN-STABILITE.md](plans/PLAN-STABILITE.md)).

**Prix.** Chaque nouvelle action doit dire ce qu'elle invalide. En développement, `lib/api.ts`
avertit dans la console au-delà de 20 requêtes en 5 secondes.

## Un écran long : un hook et des pièces

**Choix.** Un écran ou un formulaire de plus de 150 lignes se découpe en un hook qui rend son
« modèle » (`useBattlesPage`, `useBalanceForm`…) et des pièces qui le reçoivent en un seul
paramètre (`{ m }`) ; une fiche de l'admin, en sections qui reçoivent les mêmes props qu'elle.
ESLint refuse une fonction plus longue (voir [plans/PLAN-QUALITE.md](plans/PLAN-QUALITE.md)).

**Pourquoi.** Les écrans dépassaient le millier de lignes : on ne savait plus où lire l'état, ni
où poser un champ. Le modèle unique évite de recopier une liste de props à chaque pièce, et le
découpage s'est fait sans retaper le JSX, donc sans changer l'affichage.

**Prix.** Une pièce voit tout le modèle, pas seulement ce dont elle se sert ; le type
`…Model = ReturnType<typeof useX>` suit le hook sans qu'on l'écrive.

## Pages chargées à la demande, client d'API partagé

**Choix.** Le jeu (`lazyPage`) et l'admin (`lazy` de React Router) ne téléchargent le code d'une
page qu'à sa première visite. Les deux appellent l'API par le même client, `@poke/client`.

**Pourquoi.** Tout le code partait au premier affichage (560 Ko compressés pour le jeu, 500 pour
l'admin) ; et les deux `api()` divergeaient (délai maximal, erreurs réseau, réessais seulement
dans le jeu).

**Prix.** La première visite d'une page attend son téléchargement (dans le jeu, les pages sont
préchargées dès que le navigateur est libre) ; la CI plafonne le poids à l'ouverture
(`scripts/bundle-size.mjs`). Le journal des nouveautés (`releases.ts`, une trentaine de Ko
compressés et qui ne fait que grandir) est lui aussi téléchargé à part, juste après l'ouverture :
la pastille « nouveau » s'allume à son arrivée (décembre 2026, quand le jeu a dépassé le plafond).

## PWA écrite à la main

**Choix.** `public/sw.js` et `manifest.webmanifest` sont écrits à la main, sans extension Vite.

**Pourquoi.** Le besoin est petit (installation, cache des sprites, page hors ligne,
notifications) et un service worker généré est difficile à comprendre quand il se trompe.

**Prix.** Le découpage du JavaScript en plusieurs fichiers doit être vérifié avec lui.

## Textes en français dans le code, identifiants en anglais

**Choix.** Le jeu n'existe qu'en français : les textes sont écrits dans les composants. Le code
(noms de fonctions, de tables, de champs) est en anglais, les commentaires en français.

**Pourquoi.** Pas de couche de traduction à entretenir pour une seule langue.

**Prix.** Traduire le jeu demanderait d'extraire tous les textes. Le lien entre les mots du jeu
et ceux du code est tenu dans [GLOSSAIRE.md](GLOSSAIRE.md).

## TypeScript 6.0, pas plus récent

**Choix.** `typescript` est fixé à `~6.0`.

**Pourquoi.** `typescript-eslint` ne prend pas encore en charge TypeScript 7.

**À revoir** quand il le fera.

## Profils secondaires : provisoire

**Choix.** Pendant la bêta, un compte peut ouvrir une seconde partie sans autre inscription
(`beta-profiles.ts`).

**Pourquoi.** Laisser les testeurs recommencer une partie sans perdre la leur.

**À retirer** après la bêta : c'est le seul endroit où l'identité du joueur (`request.user.id`)
diffère de celle du compte (`accountUserId`).

## Le butin suit le rythme des rencontres

**Choix.** L'intervalle entre deux tirages de butin s'allonge à chaque heure passée, dans le même
rapport que celui des rencontres (6 min + 1 min par heure, contre 3 min + 0,5 min) : un tirage
pour deux rencontres, quelle que soit la durée. Réglages `lootIntervalMinutes` et
`lootIntervalGrowthMinutes`, figés au départ de chaque expédition (17 nov., migrations 0140-0141).

**Pourquoi.** Avec un butin à rythme fixe et des rencontres qui ralentissent, une longue
expédition rapportait bien plus de Balls qu'elle n'en lançait (jusqu'à 2,7 fois en 24 h) : la
Boutique et le plan de Balls ne servaient plus. Au même rythme, la part des Balls lancées que le
butin rend ne dépend plus que des tables : la chance d'une Ball (par 1 à 3) vaut cette part, de
40 à 55 % pour les Poké Balls, 15 à 20 % pour les Super, 5 à 10 % pour les Hyper, de la première
zone d'une région à la dernière ; au total, toujours moins de 100 %.

**Prix.** Tout le butin ralentit, baies, fossiles et chances d'objets de quête compris. Les baies
de rencontres accélèrent les rencontres, pas le butin : sous leur effet, on lance plus de Balls
par tirage.

## L'XP d'une expédition se partage entre les membres

**Choix.** Chaque rencontre d'une expédition rapporte son XP (XP de base × niveau / 7, bonus
compris), divisée par le nombre de membres de l'équipe : à 6, chacun en reçoit le sixième ; seul,
un Pokémon garde tout. Les bonus de région (complétions) s'appliquent ensuite à chaque part.
Figé au départ (`expeditions.xp_shared`, 20 nov., migration 0144) : les expéditions déjà parties
donnent encore le total à chaque membre. Combats, donjons et légendaires ne changent pas.

**Pourquoi.** Chaque membre recevait le total : en suivant les zones de Kanto pour tout capturer,
un starter sortait au niveau 68 de la Route Victoire (sauvages 40-48) et finissait la région au
niveau 97 ; en fin de région, 2 à 4 jours d'expéditions suffisaient pour passer du niveau 5 au
niveau 100, et la pension (2 000 XP/h, un Pokémon) ne servait plus. Partagée entre 6, l'XP donne
un niveau 39-41 à la Route Victoire (bonus de complétion compris) et 1 à 2 semaines pour le niveau
100 en fin de région.

**Prix.** Une petite équipe monte plus vite qu'une grande : à poids égal, partir à 3 donne le
double à chacun. Les combats (Champions, Conseil 4) et les seuils de PE de fin de région restent
réglés sur les niveaux d'avant : à recaler si les joueurs bloquent. Écartée : une XP réduite
quand le Pokémon dépasse le niveau des sauvages (elle plafonne chaque zone, mais ne change
presque rien au parcours).

## Une forme régionale ne sert que dans sa région

**Choix.** Un Pokémon sert dans une région (expéditions, combats, quêtes, donjons, onglets du PC)
s'il est d'une espèce de son Pokédex, sauf une forme régionale : elle ne sert que dans la région
de sa forme, lue au début de son suffixe (`alola`, `galar-standard` → `galar`). Ossatueur d'Alola
part à Alola, jamais à Kanto, bien que l'espèce Ossatueur soit du Pokédex de Kanto
(`isRegionalPokemon`, 17 nov.).

**Pourquoi.** Une forme régionale est le Pokémon de sa région, pas de celle de l'espèce
d'origine : elle n'a pas à renforcer les équipes de Kanto.

**Prix.** Une forme régionale capturée hors de sa région (une zone qui en mélange plusieurs) ne
sert pas là où on l'a trouvée. La forme ordinaire d'une espèce reste acceptée partout où son
Pokédex la compte (Caninos ordinaire à Hisui, dont le Pokédex inclut les espèces à forme de Hisui).

## Pas d'évolution par objet en expédition

**Choix.** Aucune zone ne propose un Pokémon qui ne s'obtient qu'en évoluant avec un objet
(pierre, objet tenu, Câble Link qui remplace l'échange) : Raichu, Arcanin, Crustabri… Il faut
capturer la pré-évolution et la faire évoluer. Retirés du contenu publié par la migration 0142 (17
nov.). Une rencontre de ce genre est signalée dans le tableau de bord de l'admin (`ruleIssues`,
`game-core/rule-issues.ts`) dès que l'objet s'obtient (boutique, butin, coffre, récompense) :
Leveinard reste au Parc Safari tant que la Pierre Ovale ne s'obtient nulle part, et sera signalé
le jour où elle s'obtiendra.

**Pourquoi.** Les pierres et objets d'évolution n'ont de valeur que s'ils sont le seul chemin vers
ces Pokémon.

**Prix.** C'est une alerte, pas une erreur : l'admin peut encore en mettre un dans une zone et
publier. Elle se calcule avec les évolutions de `game-core`, donc à part des contrôles de
`@poke/content`.

## Pas de troisième stade en expédition

**Choix.** Aucune zone ne propose un Pokémon au troisième stade de sa lignée (un bébé ne compte
pas comme un stade) : Papilusion, Pharamp, Galeking, Libégon… Il faut faire évoluer sa
pré-évolution. Retirés du contenu publié par la migration 0143 (19 nov.), forme par défaut
seulement : les formes Méga, Gigamax et Prismillon des zones de Kalos et Galar, qu'on n'obtient
pas en évoluant, restent.

**Pourquoi.** Trop d'évolués en expédition dispensent de faire monter ses Pokémon pour compléter
le Pokédex. Les autres évolués finaux se retirent à la main, zone par zone, dans l'admin.

**Prix.** Rien ne l'empêche : un troisième stade remis dans une zone depuis l'admin n'est pas
signalé.

## Peu d'évolués en expédition

**Choix.** Une forme finale n'apparaît que dans une seule zone de sa région, une forme
intermédiaire dans deux au plus, avec un poids bas (environ la moitié de la forme de base), et une
partie des formes finales n'apparaît nulle part. Kanto et Johto ont été réglés ainsi à la main dans
l'admin, puis repris par la migration 0146 ; Hoenn par la migration 0145 (23 nov.). Les évolutions
d'un bébé (Ronflex, Éoko…) comptent comme des formes de base. Ces règles, avec les deux
précédentes, sont écrites dans `packages/content/src/seed/expedition-rules.ts` et vérifiées par
`seed.test.ts` sur toute région qui a son propre fichier de contenu de test.

**Pourquoi.** Même raison que pour le troisième stade : faire évoluer ses Pokémon doit rester le
chemin principal pour remplir le Pokédex.

**Prix.** Le contrôle ne porte que sur le contenu de test : l'admin peut s'en écarter sans alerte.
Six écarts voulus de Kanto et Johto (Roucoups, Machopeur, Rattatac, Rapasdepic, Tentacruel,
Lamantine) sont listés dans `EXPEDITION_RULE_EXCEPTIONS`. Le contrôle des évolutions par objet y
lit PokéAPI directement, sans les surcharges de l'admin que voit `game-core/rule-issues.ts`.

## Les objets de forme se tiennent comme des Méga-Gemmes

**Choix.** Primo-Kyogre, Primo-Groudon et les formes de Deoxys s'obtiennent avec un objet de forme
(effet `formChange`), gagné au bout d'une quête de forme (`quest.kind = 'form'`, 23 nov.). Il se
tient au PC exactement comme une Méga-Gemme : même colonne `pokemon.mega_stone`, mêmes routes
(`/api/pokemon/:id/mega`), mêmes codes d'erreur ; retiré, il revient au sac. Seules les formes
Méga comptent dans la limite d'une Méga par équipe (choix de l'utilisateur) ; une
Primo-Résurgence prend le talent de sa forme (Mer Primaire, Terre Finale), une forme de Deoxys
garde le talent du Pokémon. Les boss des quêtes de formes n'ont pas de légendaire (choix de
l'utilisateur), et les anciens objets de quête « Orbe Bleu » / « Orbe Rouge » des quêtes de Kyogre
et Groudon sont devenus des éclats, pour laisser les noms officiels aux objets de forme.

**Pourquoi.** Le mécanisme de la Méga-Évolution (objet retiré du sac, forme enregistrée au
Pokédex, objet rendu au retrait, au transfert ou au relâcher) convenait tel quel ; le reprendre
évite une seconde colonne et un second jeu de règles à garder d'accord.

**Prix.** Des noms trompeurs : `megaStone`, `megaEvolve` et les codes `ALREADY_MEGA`,
`WRONG_MEGA_STONE`… désignent aussi les objets de forme. Les renommer demanderait une migration
de colonne et de changer les codes d'erreur stables ; on a préféré documenter (commentaires de la
colonne et du DTO).

## Le Pokédex ne garde que les espèces et les formes régionales

**Choix.** Depuis le 23 nov. (demande de l'utilisateur), le Pokédex du joueur n'a plus que les
espèces et la section des formes régionales (`DEX_FORM_SECTIONS`). Depuis le 8 déc., le total de
l'onglet Pokédex du menu et les classements `species` / `shiny` ne comptent plus que les espèces :
aucune forme alternative, régionale comprise (la page Pokédex montre les régionales à part, hors
pourcentage). Les
Méga-Évolutions, formes Gigamax, Primo-Résurgences et formes de combat se complètent dans les
collections : une par région pour les Méga et les Gigamax (les formes seules, sans leur Pokémon
de base), une par espèce pour les Primo et les formes de combat (forme par défaut comprise), comme Deoxys parmi les
formes naturelles (`specialFormCollections` du contenu de test, migrations 0149 et 0150). L'admin et le
wiki gardent toutes les sections (`FORM_SECTIONS`). Dans l'onglet d'une région, les collections se
suivent par catégorie (`COLLECTION_ORDER`, migration 0228) : formes des Pokémon ordinaires, formes
de combat, formes des légendaires et fabuleux, Primo-Résurgences, Méga, Gigamax.

**Pourquoi.** Ces formes sont des états passagers (objet tenu, combat) plutôt que des Pokémon à
part : les ranger avec les collections laisse le Pokédex refléter les espèces, et récompense quand
même celui qui les obtient.

**Prix.** Les classements baissent pour ceux qui avaient des Méga. Les collections des formes
Gigamax et de combat ne s'obtiennent pas encore (alerte de cohérence « Introuvable en jeu »),
comme une partie des formes naturelles. Une collection peut donc n'avoir aucune espèce, mais pas
être vide (`collectionSchema`) ; l'éditeur de l'admin propose alors les formes d'une espèce choisie
à part, sans l'ajouter à la collection.

## Le serveur n'appelle que les services push des navigateurs

**Choix.** Depuis le 23 nov. (plan de sécurité, S1), un abonnement Web Push n'est accepté que vers
FCM (Chrome, Edge, Opera…), Mozilla, Apple et Windows (`isAllowedPushEndpoint`,
`apps/api/src/game/push.ts`), en HTTPS sur le port par défaut ; refus `PUSH_ENDPOINT_REFUSED`. Les
anciens abonnements hors liste ont été purgés (migration 0151) et l'envoi les ignore. Chaque
envoi est abandonné après 10 s, 5 joueurs sont notifiés à la fois, 10 appareils au plus par
joueur, une notification d'essai toutes les 30 s.

**Pourquoi.** L'adresse vient du navigateur, donc du joueur : sans liste blanche, le serveur
envoyait une requête où on le lui demandait, réseau Docker et services internes compris.

**Prix.** Un navigateur dont le service push n'est pas dans la liste ne peut pas s'abonner ; il
faut l'ajouter (ici et dans une migration si l'on purge à nouveau). Le délai entre deux essais
est gardé en mémoire : il repart de zéro au redémarrage de l'API.

## Une politique de contenu stricte, d'abord en observation

**Choix.** Caddy envoie HSTS (un an), `X-Frame-Options DENY`, une `Permissions-Policy` et une
politique de contenu (`deploy/Caddyfile`) : tout vient du site lui-même, le seul script en ligne
(thème d'`apps/web/index.html`) est autorisé par son empreinte, pas d'`'unsafe-eval'`. Elle est
d'abord envoyée en `Content-Security-Policy-Report-Only` (violations dans la console), puis
appliquée. Le 23 nov., le jeu (connecté et non connecté) et l'admin ont été ouverts sous la
politique appliquée : seule la sonde `Function('')` de Zod est signalée, et Zod se passe alors de
compilation.

**Pourquoi.** Dernier rempart si une injection de code apparaît un jour, et pas d'affichage du jeu
dans un autre site (détournement de clic sur « relâcher » ou « supprimer le compte »).

**Prix.** Retoucher le script de thème change son empreinte : `scripts/csp-check.mjs` le détecte
en CI et affiche la nouvelle à recopier. Un service extérieur (captcha, statistiques) devra être
ajouté à la politique.

## L'admin exige un second facteur, marqué sur la session

**Choix.** Depuis le 23 nov. (plan de sécurité, S3), `requireAdmin` refuse un administrateur sans
second facteur (`ADMIN_2FA_SETUP_REQUIRED` : l'admin affiche l'activation) et une session ouverte
sans lui (`ADMIN_2FA_REQUIRED`). Le second facteur est un code TOTP (greffon `twoFactor` de Better
Auth, 10 codes de secours) ; la session porte `two_factor_verified`, posée par le serveur selon la
route qui la crée. Activation réservée aux administrateurs ; `/api/admin/*` n'existe que sur le
domaine de l'admin. Secours : `pnpm admin:promote <email> --reset-2fa`.

**Pourquoi.** Un administrateur publie le contenu, donne des objets, lit les e-mails des joueurs :
un mot de passe volé ne doit pas suffire. Better Auth ne demande le code qu'à la connexion par mot
de passe ; sans la marque, une connexion Google ou Discord l'aurait contourné.

**Prix.** Une dépendance de plus dans l'admin, `uqr` (QR code du lien `otpauth://`, sans
dépendance, chargé à la demande pour ne pas peser à l'ouverture) ; la clé à recopier et le lien
restent affichés pour qui ne peut pas scanner. « Se souvenir de cet appareil » n'est pas proposé (une session ainsi
ouverte n'a pas la marque). Tant qu'un administrateur n'a pas activé son second facteur, son mot de
passe seul permet de l'activer : à faire dès la mise en ligne.

## Inscriptions : adresse confirmée, captcha facultatif, limites par IP

**Choix.** Avec SMTP en production, un nouveau compte ne s'ouvre qu'après le clic sur le lien
envoyé (24 h, renvoyé à chaque tentative de connexion) ; les comptes antérieurs sont marqués
vérifiés (migration 0153). Le captcha Cloudflare Turnstile protège inscription, connexion et mot
de passe oublié dès que ses clés sont fournies. Better Auth limite par IP : 5 connexions par
minute, 10 inscriptions par 10 min, 3 mots de passe oubliés et 3 renvois de lien par heure,
5 codes de second facteur par minute (`AUTH_RATE_LIMITS`, `apps/api/src/auth.ts`).

**Pourquoi.** Sans confirmation, on pouvait s'inscrire avec l'adresse d'un autre et lui bloquer sa
connexion Google ; sans captcha ni limite, créer des comptes en masse.

**Prix.** Un joueur dont l'e-mail tarde (spams) attend avant de jouer. Le captcha ajoute un
service extérieur (politique de confidentialité, CSP) et ne s'affiche pas avec certains bloqueurs.
Les limites sont en mémoire (remises à zéro au redémarrage) et par IP : un établissement derrière
une seule adresse partage le même budget.

## Noms : ni compte officiel imité, ni alphabets mêlés

**Choix.** À la création d'un dresseur ou d'une guilde, `nameRefusal` (`packages/shared/src/names.ts`)
refuse les noms qui contiennent admin, modérateur, Dexpedition, staff, officiel, système (après
normalisation : accents, pleine largeur, chiffres sosies) ou valent modo, root, support…, et ceux
dont les lettres viennent de plusieurs alphabets. Les noms existants ne changent pas.

**Pourquoi.** Usurpation dans les guildes et le classement (« Аdmin » avec un A cyrillique).

**Prix.** Quelques noms innocents refusés (« Badminton », « Ψ Team ») : le message dit pourquoi.

## Modération : dans l'admin, sous un préfixe à part, sans rôle de modérateur

**Choix.** Suspendre un compte, renommer un dresseur, corriger une guilde et supprimer un message
se font dans l'admin, réservée au rôle admin avec second facteur. Toutes ces routes sont sous
`/api/admin/moderation/*` et chaque action est journalisée (`moderation.*`). Une suspension porte
une date de fin (an 9999 pour une suspension définitive) et un motif montré au joueur ; elle ferme
les sessions du compte, mais la connexion reste possible pour que le jeu affiche la fin et le
motif. Le contrôle se fait à chaque requête de jeu par un cache de 30 s de l'état des comptes
(`AccountStatusCache`), qui remplace la liste des comptes supprimés gardée en mémoire. Colonnes
`suspended_until` et `suspension_reason`, pas celles du greffon `admin` de Better Auth.

**Pourquoi.** Le premier abus doit se régler sans SQL en production. Un rôle de modérateur demande
un second contrôle d'accès et une admin qui masque le contenu : inutile tant qu'une seule personne
modère. Le préfixe permet de l'ajouter plus tard en n'ouvrant que lui. Lire l'état en base (et pas
dans le cookie de session, gardé 5 min) coupe l'accès tout de suite dans ce processus, au plus 30 s
après dans un autre.

**Prix.** Une lecture de `users` par joueur et par tranche de 30 s. Un suspendu peut créer un autre
compte : la suspension vise un compte, pas une personne. Les joueurs signalent eux-mêmes un abus
depuis le 26 novembre (voir « Signalements des joueurs », ci-dessous).

## Signalements des joueurs : copie de ce qui a été vu, limités, traités dans l'admin

**Choix.** Un joueur signale un dresseur depuis sa fiche (`POST /api/trainers/:name/report`) ou
un message de la discussion de sa guilde (`POST /api/guild/messages/:id/report`) : un motif dans
une liste fermée (`REPORT_REASONS`, sans le nom ni la triche pour un message), et un contexte
libre facultatif. Le signalement copie le nom du dresseur visé et, pour un message, son texte, sa
date et le nom de la guilde (`player_reports`) : la modération lit ce que le joueur a vu, même
après une suppression, la purge des 90 jours ou un renommage. Un seul signalement ouvert par
joueur sur le même dresseur ou le même message (409 `ALREADY_REPORTED`), au plus 10 par 24 h
glissantes (429 `REPORT_LIMIT_REACHED`), comptés en base dans la transaction du joueur. La page
Modération → Signalements les liste (à traiter, traités), ouvre la fiche du joueur visé et
supprime le message ; traiter, classer sans suite ou rouvrir est journalisé
(`moderation.report_update`), avec une note.

**Pourquoi.** Avec la discussion des guildes, un abus ne se voit plus en passant : il faut que
ceux qui le subissent puissent le dire, sans quitter le jeu. Garder une copie évite qu'un auteur
efface la preuve en supprimant son message. Le joueur n'apprend pas la suite et la personne
signalée ne sait pas qui l'a signalée.

**Prix.** La limite de 10 par jour est une constante du serveur (`game/reports.ts`), pas un
réglage du contenu : c'est un garde-fou contre les abus, pas une règle de jeu. Rien ne prévient
l'exploitant d'un nouveau signalement : le nombre à traiter est en tête de la page (suivi dans
« À faire »). Un texte copié reste en base après la purge de la discussion, jusqu'à la
suppression du signalement (aucune pour l'instant).

## Débit : budgets par route lourde et pour les écritures, discussion limitée en base

**Choix.** En plus de la limite générale (600 requêtes par minute et par joueur), chaque lecture
lourde (`HEAVY_READS` : collection, recherches, classements, fiche et Pokédex d'un autre dresseur)
a son propre compteur, 120 par minute et par joueur, et les écritures ont un budget commun de 300
par minute (`RATE_LIMIT_HEAVY_PER_MINUTE`, `RATE_LIMIT_WRITES_PER_MINUTE`, actifs en production
seulement). La discussion de guilde a sa propre règle, dans le contenu (`balance.guilds.chat`) :
un message toutes les 3 s, 20 sur 10 min, comptés en base dans la transaction du joueur ; les
messages de plus de 90 jours sont purgés chaque heure. Une recherche de dresseur demande au moins
2 caractères.

**Pourquoi.** Une recherche sans index ou toute une collection coûte cent fois une requête
ordinaire : sous la limite générale, quelques comptes suffisaient à charger la base. La
discussion, elle, écrit pour les autres : compter en base garde la limite juste après un
redémarrage.

**Prix.** Valeurs choisies larges, sans mesure de la production : un joueur qui enchaîne très vite
les actions qui rechargent sa collection (Bonbons, évolutions) peut atteindre 120 par minute ; les
profils secondaires d'un compte partagent ses compteurs. Surveiller les 429 par route dans « Santé
de l'API » et ajuster les variables (`docs/SURCHARGE.md`, 1.7). Les compteurs de requêtes sont en
mémoire, remis à zéro au redémarrage. Pas d'index trigramme sur les noms tant que les mesures ne le
demandent pas.

## Garde-fous en base : CHECK sur les compteurs de valeur

**Choix.** L'argent, les objets du Sac, les Bonbons, les parcelles achetées, les Balls et baies
réservées d'une expédition, le niveau et l'XP d'un Pokémon portent une contrainte `CHECK` (≥ 0, ou
≥ 1 pour le niveau ; migration 0155, déclarées aussi dans le schéma Drizzle). Une violation
(`23514`) répond 409 `INVALID_STATE` et s'inscrit dans les erreurs de « Santé de l'API ». La
migration ramène d'abord à la borne une valeur déjà hors limite.

**Pourquoi.** Le code vérifie avant de débiter (`quantity >= n` dans la même requête), mais une
future erreur de logique enregistrerait un solde négatif ou des objets en trop sans que personne
le voie. La contrainte l'arrête au dernier endroit sûr et annule toute la transaction.

**Prix.** La remise à la borne efface la trace d'une éventuelle valeur négative déjà en
production (aucune attendue : vérifier avant la mise en ligne, requête dans
`docs/plans/PLAN-SECURITE.md`, 4.1). Pas de borne haute : les plafonds (niveau 100, bonheur…)
restent des règles du jeu, dans le contenu.

## Conteneurs restreints : l'API sans root, en lecture seule

**Choix.** L'image `api` tourne en utilisateur `node` ; dans `docker-compose.prod.yml`, aucun
service ne peut gagner de droits (`no-new-privileges`), l'API et Caddy perdent toutes leurs
capacités Linux (Caddy garde l'ouverture des ports 80 et 443) et n'écrivent que dans leurs volumes
et dans `/tmp` (`read_only`, `tmpfs`). Postgres garde ses capacités. La tâche `images` de la CI
lance ces conteneurs tels quels.

**Pourquoi.** Une faille d'exécution de code dans l'API ne donnerait qu'un utilisateur sans droits,
incapable de modifier le code servi ou d'installer quoi que ce soit dans le conteneur. Postgres
démarre en root pour préparer son dossier de données avant de passer à l'utilisateur `postgres` :
lui retirer ses capacités demande une liste fine, invérifiable sans le serveur.

**Prix.** Le code de l'API ne peut écrire aucun fichier hors de `/tmp` en production (l'instantané
du contenu n'est écrit qu'en développement). Le volume des illustrations doit appartenir à `node`
(uid 1000) : un volume créé avant ce changement se corrige une fois (`docs/MISE-A-JOUR.md`).

## Sauvegardes chiffrées hors du VPS, clé privée hors du VPS

**Choix.** `deploy/backup.sh` garde ses sauvegardes en clair sur le VPS, mais n'envoie hors de
lui que des copies chiffrées par `age` pour une clé publique (`BACKUP_AGE_RECIPIENT`). La clé
privée est créée sur l'ordinateur de l'exploitant et rangée dans son coffre ; sans clé publique,
rien n'est envoyé.

**Pourquoi.** Les sauvegardes contiennent les e-mails et les empreintes de mots de passe : le
stockage distant (un compte chez un hébergeur) ne doit rien pouvoir en lire. Une clé publique sur
le VPS suffit pour chiffrer ; même un VPS compromis ne déchiffre pas les copies déjà envoyées.
Les copies locales restent en clair pour que `restore.sh` répare vite une mise à jour ratée : le
VPS porte de toute façon la base.

**Prix.** Clé privée perdue = copies distantes illisibles : la garder en deux endroits. Une
restauration depuis la copie distante passe par l'ordinateur de l'exploitant (déchiffrement), puis
`scp` vers le VPS (`docs/MISE-A-JOUR.md`). Le disque du VPS porte chaque sauvegarde deux fois.

## Audit continu : toutes les dépendances, tout l'historique, toutes les routes

**Choix.** La CI lance `pnpm audit --audit-level high` sur **toutes** les dépendances (pas
`--prod`), gitleaks sur **tout** l'historique Git à chaque fois (binaire officiel vérifié par son
empreinte, pas l'action GitHub), et `route-security.test.ts` appelle **toutes** les routes que
`buildApp` déclare (`routes`, relevées par un `onRoute`), plutôt qu'une liste écrite à la main.
Dependabot ouvre ses PR vers `dev`, groupées par semaine.

**Pourquoi.** L'image de production installe aussi les dépendances de développement (tsx lance
l'API, sharp sert à `pnpm sprites:download`) : `--prod` laissait passer trois failles élevées de
sharp. Le dépôt est public : un secret retiré par un commit suivant reste lisible, d'où la relecture
de tout l'historique (quelques secondes). Une liste de routes à tenir à jour oublierait justement
la route ajoutée sans contrôle ; relever les routes déclarées fait échouer la CI dès qu'une
nouvelle route n'est ni protégée ni déclarée publique, et une nouvelle route à `:id` ni classée.
L'action gitleaks demande une licence pour les comptes d'organisation et s'exécute avec un jeton ;
le binaire n'a besoin de rien.

**Prix.** Une faille élevée publiée dans un outil de développement bloque la CI, donc le
déploiement, jusqu'à la mise à jour ou à son acceptation écrite (`pnpm.auditConfig.ignoreGhsas`,
`docs/SECURITE.md`). La version de gitleaks se monte à la main (version et empreinte dans
`ci.yml`). Le test des routes ne voit pas une fuite qui répondrait quand même 404 (refus d'un
autre contrôle placé avant celui du propriétaire) : il exige le code de refus attendu, et vérifie
que le propriétaire, lui, trouve l'objet.

## Suivi de l'exploitant : une page « À faire » dans l'admin, en base

**Choix.** Ce qu'il reste à faire ou à surveiller (suites d'une mise en production, réglages à
recaler, rappels datés) vit dans la table `admin_tasks`, affichée et modifiée dans la page
« À faire » de l'admin. Deux sortes (à faire, à surveiller), une date facultative « à partir du »,
un texte libre. Une liste livrée avec le code s'écrit dans une migration (`0156`).

**Pourquoi.** Les points ouverts étaient dispersés entre les plans, les PR et les conversations ;
l'exploitant veut une seule liste, qu'il coche lui-même, depuis n'importe où. Un fichier du dépôt
demanderait un commit pour cocher une case, et passerait par `main` (donc par un déploiement).
La table est partagée entre administrateurs et chaque changement est journalisé comme le reste.

**Prix.** La liste de production et celle d'une base locale divergent : une tâche ajoutée en local
n'existe pas en production (et l'inverse). Les plans gardent l'historique de leurs points ouverts ;
la page, l'état courant.

## Sinnoh : Manaphy et Phione non reproductibles, Regigigas lié aux colosses de Hoenn

Sinnoh (migration `0157_sinnoh`, 24 nov.) suit Hoenn : même courbe de PE, de niveaux et d'argent,
équipes limitées au Pokédex de la région, Champions à effectif égal. Trois écarts :

- **Manaphy et Phione ne se reproduisent pas** (surcharge `breedable: false`). Dans les jeux, leurs
  groupes d'œufs le permettent ; ici, un œuf de pension aurait copié un fabuleux, qui ne s'obtient
  qu'en quête. Phione a donc sa propre quête, ouverte après celle de Manaphy.
- **Regigigas demande les trois colosses de Hoenn** (étape `completed('regirock', 'registeel',
'regice')`) : une équipe de Sinnoh ne peut pas les emmener, comme dans les jeux où ils le
  réveillent.
- **Pas d'objet d'évolution dans le butin** : les espèces qui n'évoluent qu'avec un objet tenu
  (Dimoret, Scorvol, Rhinastoc, Élekable, Maganon, Porygon-Z, Noctunoir) attendent une mécanique
  d'obtention à venir ; elles sont notées dans « À faire ». Elles l'ont depuis : les souterrains (ci-dessous).

## Souterrains : les objets d'évolution s'obtiennent en y creusant, zone après zone

**Choix.** Un bâtiment, ouvert avec Sinnoh (`tabUnlocks.underground`, migrations 0159-0160, 25
nov.) : le joueur envoie de 1 à 3 Pokémon Sol dans **l'unique galerie** pour la durée de son choix
(1 à 24 h). Pendant la fouille, ils descendent de zone en zone, une par palier d'objets
(`undergroundZones`) : Galeries les 2 premières heures, Profondeurs de 2 h à 10 h, Cœur de la Terre
au-delà (0163, 26 nov.). Chaque Pokémon donne un coup de pioche par heure (`digMinutes`), qui ne tire
que dans la table de la zone où il est à ce moment (`zoneDigCounts`) : toutes les pierres dans les
Galeries (les rares un peu moins souvent, 0162), les objets d'évolution à tenir au Cœur de la
Terre ; les Profondeurs attendaient de nouveaux objets (ce sont depuis les objets tenus à bonus,
ci-dessous). Le butin se calcule à la réclamation, avec la graine et
la version de contenu du départ, comme une expédition. Rappelés avant la fin, les Pokémon rentrent
**sans rien** (sauf avec Roc Solide : voir les talents des souterrains, ci-dessous) ; une fouille terminée ne se rappelle plus, elle se réclame. Un palier peut avoir une
condition (`unlock`), figée au départ dans `tier_ids` : c'est ainsi que les objets des régions à
venir s'ajouteront, dans une zone ouverte par leur région ; une zone fermée ne rapporte rien (les
Pokémon y passent quand même). Les objets déjà trouvés dans des zones d'expédition y restent.

**Pourquoi.** Les espèces de Sinnoh qui évoluent avec un objet tenu n'avaient aucune source, et le
butin des zones les avait volontairement perdues (0142). Une source à part, réglable par zone,
donne la main sur leur rareté sans toucher l'équilibrage des expéditions. Des zones traversées
plutôt que des paliers cumulés : la durée choisie dit vraiment où l'on va (une fouille courte pour
les pierres, une longue pour les objets tenus), et l'avancement se lit sur la barre. Une seule
galerie (0164 retire son numéro et le réglage du nombre de galeries) : la fouille prend toute la
largeur de l'onglet pour montrer où en sont les Pokémon. Le rappel sans rien évite de lancer 24 h
« pour voir » et de rappeler dès qu'un objet tombe (le butin n'est pas connu avant la fin, de
toute façon).

**Prix.** Les chances de départ (2 %, 1,5 %, 0,6 % par coup) sont posées sans simulation : à
surveiller (« À faire »), d'autant que les pierres ne profitent plus que de 6 coups de pioche au
plus par fouille (deux heures, trois Pokémon), quelle qu'en soit la durée. La Pierre Ovale n'y est
pas, pour garder Leveinard au Parc Safari. Pas encore de notification de fin de fouille.

## Talents des souterrains : des talents de Pokémon Sol, des bonus figés au départ

**Choix.** Cinq talents existants reçoivent un effet de fouille en plus de leurs effets
(migrations 0169-0170, 26 nov.), choisis parce que seuls des Pokémon Sol les ont, ou presque :
Piège Sable (cadence +33 %, `digRate`, pour lui seul), Voile Sable (cadence +10 %), Ruée Sable
(descente +50 %, `digDescent`, pour l'équipe), Force Sable (descente +10 %), Roc Solide (brique
`keepDigOnRecall` : rappelée avant la fin, la fouille rapporte ce qu'elle a trouvé sur les minutes
entières écoulées). La cadence divise l'intervalle entre deux coups de pioche du Pokémon ; la
descente divise la durée d'entrée de chaque zone, arrondie à la minute supérieure (+50 % : 2 h →
1 h 20). Les descentes s'additionnent **sans plafond** (trois Sablaireau : +150 %, le Cœur de la
Terre en 4 h). Un coup de pioche compte dans la zone où il **tombe** (au bout de son intervalle,
`zoneDigCounts`), pas dans celle où son intervalle a commencé : compté au début, il effaçait
l'avance de la descente (Ruée Sable ne donnait aucun coup de plus dans les Profondeurs, corrigé le
10 déc. ; sans talent, rien ne change, les zones s'ouvrant sur des heures pleines). Les bonus sont **figés au départ** (`underground_digs.bonuses`, calculés par
`digBonuses`) ; une fouille partie avant n'en a aucun (colonne à `null`).

**Pourquoi.** Des paramètres à part plutôt que `lootRolls` : ajouter les souterrains à ce dernier
aurait donné un bonus de fouille à Ramassage, Glue ou Œil Composé sans qu'on le décide. Le cumul
sans plafond est voulu : réunir trois porteurs d'un talent caché (Patch Talent) est un
investissement. Figer les bonus garde le résultat recalculé à la réclamation identique à l'aperçu
du départ, même si le talent ou son réglage change entre-temps. Sans bonus, le calcul et l'ordre
des tirages sont ceux d'avant : les fouilles en cours au déploiement rapportent la même chose.

**Prix.** Roc Solide affaiblit la raison du rappel sans rien (lancer 24 h « pour voir ») : c'est le
bonus qu'il apporte. La cadence n'est pas un nombre rond de minutes (+33 % : environ 45 min).

## Objets tenus : un emplacement à part, cinq niveaux, 20 exemplaires pour le maximum

**Choix.** Un Pokémon tient un objet à bonus (effet `heldBonus`, migrations 0165-0166, 26 nov.)
**en plus** d'une Méga-Gemme ou d'un objet de forme : deux colonnes de `pokemon`, `mega_stone` et
`held_item_id`/`held_item_level`. Un objet trouvé est au niveau 1 ; l'améliorer consomme des
exemplaires identiques **au niveau 1** (`balance.heldItems.upgradeCosts`, 2, 4, 5 puis 8 : cinq
niveaux, 20 exemplaires en tout pour le niveau 5). Le bonus de l'effet est celui du niveau maximal ;
chaque niveau en donne une part égale (+4 % par niveau pour un objet de type). Les exemplaires au
niveau 1 restent dans `inventory`, les exemplaires améliorés qu'aucun Pokémon ne tient vont dans
`held_item_stock` (une ligne par objet et par niveau) : ils sont interchangeables, une quantité
suffit. 27 objets : un par type sans les encens (la Peau Métal, déjà objet d'évolution, sert aux
deux), Bandeau Muscle, Lunettes Sages, Ceinture Pro, Vive Griffe, Lentilscope, Œuf Chance, Pièce
Rune, Grelot Zen et les Restes (ajoutés le 27 nov.). Ils ne se trouvent qu'au palier 2 des souterrains
(2 % chacun par coup) : les objets de type dans les Profondeurs, les autres dans les Cavernes
Oubliées (0189).

**Où les bonus jouent.**

- Dégâts, Vitesse, critique : dans les **combats en temps réel** (donjons, dresseurs, légendaires),
  figés dans la mise en place (`withHeldItem`, avant les talents). Le bonus de dégâts est un facteur
  à part (`held` de `DungeonFighter`) : neutraliser un talent (Gaz Inhibiteur) ne le retire pas. La
  PE et les expéditions ne changent pas : les objets décrivent des attaques, qu'une expédition n'a
  pas.
- Lentilscope : **+20 points** au taux de critique (6,25 % → 26,25 %), pas × 1,2 (7,5 %, invisible).
- Restes (bonus `hpRegen`, 0179, 27 nov., demande de l'exploitant) : 1/16 des PV max toutes les
  5 s au niveau maximal (`percent` 6,25 et `intervalSeconds` 5 sur l'effet). Le soin tombe aux
  multiples de l'intervalle depuis le départ, pour le Pokémon au combat à cet instant : une horloge
  fixe, comme les pertes de statut, que rappeler le Pokémon ne remet pas à zéro (sinon des
  changements rapprochés le priveraient de soin). À instant égal, il passe après les attaques et
  les pertes de statut ; rien à pleins PV. L'intervalle est sur l'effet, pas dans l'équilibrage :
  l'objet se décrit seul (« toutes les 5 s ») et un autre objet de soin pourrait avoir le sien.
- Œuf Chance : toute l'XP gagnée par le porteur (expéditions, combats, pension), pas les Super
  Bonbons ni les Bonbons de lignée, qui donnent des niveaux. Grelot Zen : tous les gains de bonheur
  (Baie Grena comprise), les pertes ne changent pas. Pièce Rune : l'argent des combats (dresseurs,
  donjons), la meilleure de l'équipe seulement.
- Ces trois-là se lisent **au résultat** sur l'objet tenu à ce moment ; un Pokémon occupé ne peut ni
  changer d'objet ni l'améliorer (`POKEMON_BUSY`), pour que le résultat ne dépende pas d'un
  changement en cours de route.

**Un objet de type ne va qu'à un Pokémon de ce type** (demande de l'exploitant, 26 nov.) :
`canHoldItem` refuse le Charbon à Pikachu ; la fiche ne le propose pas et le serveur répond
`CANNOT_HOLD_ITEM`. Les types comptés sont ceux de la forme durable (Raichu d'Alola tient la
Cuillère Tordue) ; une forme qui vient de ce que le Pokémon tient (Méga-Évolution, objet de forme,
Arceus avec une Plaque) compte pour les types de son espèce, puisqu'elle part avec l'objet : sinon
Dracaufeu Méga X garderait son Croc Dragon une fois redevenu Feu/Vol. Une évolution qui fait perdre
le type rend l'objet au joueur (`returnedHeldItemId`, Évoli → Aquali avec un Mouchoir Soie), dit à
l'écran de l'évolution ; refuser l'évolution aurait bloqué une lignée pour un objet qui se reprend.
Les objets sans type (Vive Griffe, Œuf Chance…) vont à tous.

**Pourquoi.** Un emplacement à part : les Méga-Gemmes fixent une forme, les objets tenus donnent un
bonus ; les mêler aurait fait choisir entre Méga-Évolution et objet. Peu de niveaux et un total fixe
(demande de l'exploitant : 20 exemplaires pour le maximum) gardent l'amélioration lisible ; les coûts
croissants récompensent d'abord le premier niveau. Les coûts sont du contenu : en retirer un
ramène les objets au-delà au nouveau maximum (`heldBonusPercent` plafonne), sans rien écrire.

**Prix.** La chance de 2 % (environ 12 objets par fouille complète, répartis sur 26) est posée sans
simulation : à surveiller (« À faire »). Les joueurs qui n'ont pas Sinnoh n'y ont pas accès.

## Multi-Type : la Plaque change la forme d'Arceus, pas seulement son type

**Choix.** Le talent d'Arceus (brique `heldItemType`, migration 0167, 26 nov.) lui fait prendre le
type de la Plaque qu'il tient : une Plaque est un objet tenu à bonus (+20 % au type, dans
l'emplacement `held_item_id`) qui porte en plus l'effet `typeChange`. Donner ou reprendre l'objet
(et débloquer le talent avec une Pilule) **écrit la forme** du type dans `pokemon.form_id` (Arceus
Feu, l'une des formes PokéAPI d'un seul type), enregistrée au Pokédex ; sans Plaque, forme normale.
L'attaque suit les types de la forme, comme pour tout Pokémon (`effectiveDungeonMove`). Les deux
modificateurs d'attente de Multi-Type (+15 % de dégâts infligés, −10 % subis) sont retirés s'ils
n'avaient pas été retouchés.

**Arceus seul tient une Plaque** (demande de l'exploitant) : `canHoldItem` réserve un objet à
`typeChange` aux espèces dont un talent possible a la brique, même avant que la Pilule débloque ce
talent. Les autres Pokémon ne voient pas les Plaques dans la liste des objets à tenir de leur fiche,
et le serveur les refuse (`CANNOT_HOLD_ITEM`). La règle part du talent plutôt que du numéro
d'Arceus : un autre talent du même genre (Système Alpha de Silvallié) suivrait sans code. Les 17
Plaques (0168, 26 nov. ; ni Renouveau ni Légende, propres à Légendes Pokémon : Arceus) sont
épiques, revendues 3 000 ₽ ; elles se trouvent dans les Strates Originelles des souterrains
(ci-dessous).

**Pourquoi.** Le type d'un Pokémon se lit partout à partir de sa forme (`ctx.species(id, formId)` :
affinités des zones, combats, faiblesses, wiki, sprite). Calculer le type à la volée aurait demandé
de passer l'objet tenu à chacun de ces endroits ; écrire la forme au moment où l'objet change, comme
pour une Méga-Gemme, ne touche qu'aux trois actions qui la changent et rend les formes d'Arceus
trouvables (collections). Un Pokémon occupé ne peut pas changer d'objet : sa forme ne bouge pas en
cours d'activité.

## Souterrains par paliers : un parcours choisi au départ, les Plaques d'Arceus au palier 3

**Choix.** Les souterrains se descendent **par paliers** (migrations 0173-0177, 26 nov.) : chaque
zone a son palier (`tier.level` : Galeries 1, Profondeurs 2, Cœur de la Terre et Strates
Originelles 3), et toutes les zones d'un palier ont la même durée d'entrée. Au départ d'une
fouille, le joueur choisit **une zone par palier**, son parcours, en la touchant dans l'arbre
des zones de la fenêtre de départ (les paliers de haut en bas, un tunnel relie les zones choisies
depuis l'entrée, et la durée se règle à l'ascenseur, à droite : plus la fouille est longue, plus
la cabine descend ; elle ne s'arrête que là où tombe un coup de pioche de l'équipe choisie
(`digStops`, 10 déc. : toutes les heures sans talent, toutes les 45 min 7 s avec Piège Sable),
car s'arrêter ailleurs, à l'entrée d'une zone avancée par la descente par exemple, allonge la
fouille sans rien rapporter ; la descente place les étapes, la cadence les arrêts ; la durée la
plus courte est avancée au premier coup de pioche du plus rapide (`minDigMinutes`, vérifié par le
serveur avec l'équipe : 46 min avec Piège Sable) ; les graduations ne marquent que des arrêts ; 3 déc., à la place du cylindre de chaque palier sur la barre horizontale ;
la section « Zones et objets » de l'onglet, qui le gardait, est retirée le même jour : la fenêtre
de départ montre déjà les objets de chaque zone ; sur téléphone, les zones d'un
palier s'empilent, une par ligne, pour que leur nom se lise en entier) ; la première zone
d'un palier est celle par défaut (`digRoute`). Le parcours est enregistré complet avec la fouille
(`underground_digs.route`), comme les zones ouvertes et les bonus. Le serveur refuse une zone
fermée (sauf la zone par défaut, traversée sans rien rapporter), inconnue ou deux zones d'un même
palier (`INVALID_DIG_ROUTE`). Les 17 Plaques sont dans les **Strates Originelles**, 1 % chacune
par coup de pioche, ouvertes par la quête de forme « Les Plaques d'Arceus » (après celle d'Arceus :
une expédition avec Arceus, des Pages de carnet, des captures et des expéditions de Pokémon Sol,
puis Basile), qui ne donne rien d'autre que cette zone.

**Pourquoi.** Une zone en plus au bout du chemin aurait allongé toutes les fouilles ou mélangé les
Plaques aux objets d'évolution. Une zone à choisir à son palier garde la durée telle quelle et
fait d'un vrai choix ce qui se cherche : les objets pour faire évoluer, ou les Plaques pour
Arceus. Ranger les zones par palier, plutôt qu'en remplaçantes d'une zone précise (premier essai,
`alternativeTo`, 0174), laisse ajouter d'autres zones à n'importe quel palier sans code. La quête
vient après Arceus, puisque seul Arceus tient une Plaque ; elle n'offre pas de Plaque, pour que
toutes se cherchent au même endroit.

**Prix.** 1 % par Plaque et par coup, sans simulation : une fouille de 24 h à trois Pokémon donne
42 coups dans les Strates, soit environ 7 Plaques, et chaque Plaque y a environ une chance sur
trois ; il en faut 20 pour le niveau maximal. À surveiller (« À faire »). Les objets du Cœur de la
Terre ne s'obtiennent pas pendant une fouille vers les Strates.

**Les appareils de Motisma au palier 2** (demande de l'exploitant, 28 nov., migration 0181) : sur
le même modèle, la quête de forme « Les appareils de Motisma » ne donne plus les cinq appareils
(ni les 50 000 ₽ des autres quêtes de formes) : elle ouvre le **Laboratoire de Charon**, au palier
2 avec les Profondeurs et les Cavernes Oubliées (de 2 h à 10 h), où les cinq appareils sont à 2 % chacun par coup de pioche.
Une fouille de 10 h ou plus à trois Pokémon y donne 24 coups, soit environ 2 à 3 appareils, et
chaque appareil un peu plus d'une chance sur trois : il n'en faut qu'un de chaque, d'où une chance
double de celle des Plaques. Le choix se paie en objets tenus, que les deux autres zones du palier ne
donnent pas pendant ce temps. Les joueurs qui avaient déjà terminé la quête gardent leurs appareils.

**Les Modules de Genesect au palier 3** (demande de l'exploitant, 17 déc., migration 0219) : même
modèle pour Unys, la quête « Les Modules de Genesect » ne donne ni les quatre Modules ni argent :
elle ouvre l'**Atelier Plasma**, au palier 3 avec le Cœur de la Terre, la Faille Magmatique et les
Strates Originelles (après 10 h), où les quatre Modules sont à 2 % chacun par coup de pioche. Une
fouille de 24 h à trois Pokémon y donne 42 coups, soit environ 3 Modules, et chaque Module un peu
plus d'une chance sur deux. Unys n'étant pas encore en production, aucun joueur n'avait de Module.

## Quêtes de guilde selon l'avancée des membres

**Choix.** Une quête de guilde n'est tirée que si ses membres peuvent la faire avancer : chaque
modèle a sa condition de déblocage (`unlock`, la brique des régions et des lots de coffres). Elle
doit être celle de l'onglet où l'on fait avancer son objectif (`GUILD_OBJECTIVE_TABS`,
`packages/content/src/schemas/guilds.ts` : donjons réussis → Donjons, œufs éclos → Pension,
captures et expéditions → Expéditions, combats et argent → Combats) ; le contrôle de cohérence
alerte sinon (`checkQuestFeatureUnlock`, `packages/content/src/integrity/guilds.ts`). Quand elle n'est pas
`always`, la quête attend que `balance.guilds.questUnlockedMembers` membres actifs (2 par défaut,
tous les membres actifs s'ils sont moins nombreux ; les inactifs ne comptent pas, une guilde dont un
seul membre est actif est traitée comme une guilde d'un membre) la remplissent (`isGuildQuestAvailable`,
`packages/game-core/src/guilds.ts`). Un membre est actif s'il est venu jouer ces
`balance.guilds.questActiveDays` derniers jours (7 ; `users.last_seen_at`, `guildActiveSince`).
L'avancée des membres actifs est lue au tirage, une fois par jour et par semaine (`drawMembers`,
`apps/api/src/game/guilds/quests.ts`), et seulement s'il y a une quête à débloquer
(`guildQuestsToUnlock`).

**Pourquoi.** Une guilde de débutants recevait des quêtes de donjons qu'aucun membre ne pouvait
avancer : un coffre perdu d'avance. Un champ par quête plutôt qu'une règle déduite de l'objectif
(première version, jamais en production) : deux quêtes de même objectif peuvent s'ouvrir à des
moments différents, et l'admin voit et règle la condition sur la quête. Un seuil de plusieurs
membres plutôt qu'un seul : une quête difficile tirée pour un seul membre avancé reposerait sur
lui. Les membres actifs seulement : un membre avancé parti depuis longtemps ne la ferait pas
avancer.

**Prix.** Les quêtes déjà tirées restent jusqu'à la fin de leur période, même si un membre avancé
quitte la guilde. Une condition ne suit pas d'elle-même l'onglet de son objectif : changer la condition
des Donjons dans l'équilibrage demande de changer aussi celle de la quête de donjons (le contrôle
de cohérence le rappelle, en alerte). Une guilde de débutants tire ses quêtes difficiles parmi moins de modèles.

## Invocations : un objet qui lance un combat légendaire, consommé au départ

**Choix.** Un objet peut invoquer un Pokémon (effet `summon`, la Clé de Voûte pour Spiritomb) :
utilisé depuis le sac, il lance le même combat qu'un légendaire de quête (renfort, déchaînement,
une seule Ball à chance fixe). Le combat est une ligne de `legendary_battles` dont la source est
l'objet (`summon_item_id`) au lieu de la quête (`quest_id`, une contrainte exige l'un ou l'autre),
et le Pokémon visé se lit sur l'effet de l'objet (`summonTarget`). L'objet est consommé au
lancement ; il n'y a ni délai avant de recommencer ni Pokédex régional imposé à l'équipe. Une
nouvelle invocation du même objet attend que le Pokémon vaincu ait reçu sa Ball ; un seul combat
légendaire (quête ou invocation) à la fois. Le Pokémon capturé a l'origine `summon`.

**Pourquoi.** Réutiliser la table et le moteur des combats légendaires donne d'un coup le combat en
temps réel, le règlement en absence (`settleFinishedLegendaryBattle`), la Ball et la chaîne
chromatique, sans une seconde série de routes. Un effet générique, réglé dans l'admin (Pokémon,
niveau, IV, combat), permet d'ajouter d'autres invocations sans code. L'objet consommé au départ
remplace le délai des légendaires : sa rareté (1 % par coup de pioche dans les Cavernes Oubliées, depuis 0189) règle
la fréquence des combats. Pas de Pokédex régional : l'objet ne vient d'aucune quête de région.

**Prix.** Une défaite, une fuite ou une Ball ratée coûtent une clé entière. Le combat d'invocation
se suit depuis le Sac seulement, pas depuis l'onglet Quêtes (qui le compte toutefois comme un combat
en cours).

## Artefacts : des trésors à vendre ou à exposer

**Choix.** 24 artefacts (Petit Champi, Perle, Pépite, Vieux Sou… jusqu'au Vieux Tortil), de la
catégorie `artifact`, n'ont pas d'effet : ils se vendent, à leur prix des jeux (de 200 à 300 000), sauf trois reliques baissées (0190).
Ils se trouvent dans les souterrains, mêlés aux autres objets, d'autant plus profond qu'ils sont
précieux (voir « Souterrains : deux zones par palier » plus bas). Ils s'exposent au Musée, dans
leur page (voir « Musée » ci-dessous) ; leur ancienne collection « Artefacts »
(`collection.itemIds`, jamais mise en production) a été retirée (0192-0193), ses dépôts gardés.

## Musée : un exemplaire de chaque objet, une page par catégorie

**Choix.** Onglet `museum` (section Collection). Chaque page est une catégorie d'objets réglée dans
l'admin (`balance.museum.pages` : catégorie, titre, bonus) et montre les objets **obtenables** de
la catégorie (`obtainableItemIds` : boutique active, butin, coffre, récompense, Méga-Gemme de
donjon) et **exposables** : chaque objet a son attribut `museum` (case « Exposable au Musée » de
sa fiche dans l'admin, oui par défaut ; `museumItemIdsByCategory`). Le Charme Chroma est à non
(0195) : il n'agit que dans le sac et perdrait son effet une fois exposé ; le contrôle de cohérence
alerte si un objet à effet « au sac » reste exposable. Le joueur dépose un objet à la fois (`POST /api/museum/deposit`) : un exemplaire quitte
le sac pour toujours (`item_deposits`). Le dépôt qui remplit une page l'inscrit dans
`reward_claims` (`kind = 'museum'`, `reward_id` = catégorie) : son bonus d'argent gagné en combat
(`moneyPercent`, 5 % par défaut, 2 % avant 0197) s'ajoute à `playerBonuses` et reste acquis même si des objets
s'ajoutent ensuite à la page ; une page retirée dans l'admin ne compte plus, et le bonus suit le
réglage en vigueur.

**Pourquoi.** Choix de l'utilisateur : déposer plutôt que « trouvé une fois » (un vrai arbitrage
entre vendre ou utiliser et compléter), pages choisies dans l'admin (les objets de quête, rendus,
les coffres, ouverts, et les objets de forme, gagnés une seule fois en récompense de leur quête,
ne s'y prêtent pas : la page « Objets de forme » a été retirée en 0196 et le contrôle de cohérence
alerte si une de ces pages revient), bonus limité à l'argent des combats (le bonus
`money` existant). Le bonus inscrit au dépôt plutôt que recalculé : une nouvelle région qui ajoute
des Méga-Gemmes ne retire pas un bonus déjà gagné. Le dépôt est objet par objet ; le dernier
exemplaire du sac demande une confirmation, car rien ne revient.

**Affichage.** Chaque page est une salle dessinée dans le code (`roomBackdrop.ts`, perspective à
un point de fuite ; la salle prend toute la largeur et sa hauteur suit la fenêtre : le sol remonte
et le mur rétrécit pour qu'elle tienne sans défiler) où les objets sont posés sur des piédestaux en fausse 3D, en cercle sur une estrade qu'on
fait tourner ; seul l'objet de devant montre sa plaque et son bouton « Déposer ». Une page de plus
de 12 objets garde une seule salle mais a plusieurs alcôves (`pageAlcoves`), le cercle restant
lisible ; le panneau du haut ne parle que de la page entière (c'est elle qui donne le bonus) ; les flèches du panneau passent d'une page à l'autre. Deux
panneaux de bois sont plantés au premier plan, dessinés dans la salle comme le reste
(`roomSigns.ts`) : à gauche la pancarte du plan du Musée (chaque page, son avancée, son bonus), à
droite des flèches côte à côte, sans texte, vers l'alcôve précédente ou suivante (une seule au
bout : les alcôves ne bouclent pas). Découper en salles enchaînées par les
flèches perdait le joueur dans les grandes catégories. La géométrie est un calcul pur (`roomGeometry.ts`, testé). Choix de l'utilisateur, d'après une
maquette.

**Téléphone et vitrine** (4 déc.). Sur un téléphone, la salle réduite à ~35 % rendait les objets
minuscules, tandis que panneau et plaque, qui gardent une taille lisible, en cachaient la moitié, et
que la pancarte et les flèches plantées étaient trop petites à toucher (le plan, ouvert dans la
salle, y était même coupé). Sous `sm` (`useNarrow`), la salle garde son dessin mais rien par-dessus :
panneau, bouton « Plan » et flèches des alcôves (« 1 / 6 », sans le mot) au-dessus, plaque et
rotation au-dessous ; elle prend sa hauteur la plus basse et se recadre sur l'estrade (`compact`).
Sur ordinateur, rien ne change. S'y ajoute une seconde vue, la **vitrine** : tous les objets de
la page en grille, chacun avec son stock et « Déposer », plus rapide pour déposer beaucoup d'objets
et lisible partout ; la salle reste la vue par défaut, le choix est retenu dans le navigateur
(`museum-view`). Choix de l'utilisateur.

## Souterrains : deux zones par palier, artefacts et fossiles mêlés aux autres objets

**Choix.** Chaque palier a deux zones ouvertes à tous, la première par défaut : Galeries (pierres
de Kanto) ou Grotte Cristalline (les autres pierres) ; Profondeurs (objets de type, Peau Métal
comprise) ou Cavernes Oubliées (les autres objets tenus, la Clé de Voûte) ; Cœur de la Terre
(objets d'évolution des premières régions) ou Faille Magmatique (ceux de Sinnoh). Les zones d'une
quête (Laboratoire de Charon, Strates Originelles, Atelier Plasma) s'y ajoutent. Artefacts et fossiles n'ont pas
de zone à eux : ils sont répartis au hasard entre les deux zones ouvertes à tous de chaque palier
(`MIXED` dans `seed/underground.ts`, migration 0189). Palier 1 : les 8 artefacts les moins chers
(6 %, 4 % à 1 000) et les fossiles courants (Nautile, Dôme, Racine, Griffe, 4 %, comme les sites
de fouilles des expéditions) ; palier 2 : les 8 de prix moyen (1,5 % ou 1 %) et les fossiles
rares (Crâne, Armure 1,5 %, Vieil Ambre 0,8 %) ; palier 3 : les 8 plus chers (de 1 % au Vieux
Ducat à 0,1 % au Vieux Tortil), jamais dans les zones d'une quête.

**Pourquoi.** Choix de l'utilisateur, qui remplace les trois zones d'artefacts et le Gisement
Fossile du palier 1 (jamais en production) : une zone réservée aux artefacts ou aux fossiles
n'était qu'un détour, alors qu'un trésor trouvé au milieu des objets utiles récompense chaque
fouille. Les chances tiennent compte du nombre de coups de pioche de chaque palier (6 au plus au
palier 1, 24 au palier 2, 42 au palier 3, à trois Pokémon) : environ trois artefacts par fouille au
palier 1 comme avant, et environ 30 000 d'artefacts par fouille de 24 h au palier 3 (le Vieux
Tortil une fouille sur 24 environ), à surveiller (tâche « Zones des souterrains »). Les souterrains
s'ouvrent avec Sinnoh, donc les fossiles de Kanto, Hoenn et Sinnoh sont toujours débloqués quand
on y creuse : pas de condition par fossile. Les fossiles d'une région à venir s'ajouteront aux
tables, ou à une zone ouverte par cette région (`tier.unlock`) s'il faut les réserver.

Le Sachet Senteur (Galeries) et le Chantibonbon (Grotte Cristalline) y sont à la chance de la Pierre
Soleil (1,5 %), en butin supplémentaire réservé à qui a débloqué Kalos, comme ses fossiles
(migrations 0237 et 0238, choix de l'utilisateur).

## Supervision : les requêtes SQL de chaque requête lente, sans outil externe

**Choix.** Chaque requête HTTP compte ses requêtes SQL (nombre, temps cumulé en base, texte de la
plus lente sans les valeurs des paramètres) : moyenne par route et détail des 50 dernières
requêtes lentes dans « Santé de l'API », et dans la ligne « Requête lente » des journaux. Les
requêtes SQL sont rattachées à la requête HTTP par `AsyncLocalStorage` (`query-profile.ts`) ;
leur durée est mesurée en enveloppant `execute` et `all` des requêtes préparées des deux pilotes
de Drizzle (`observeQueries`, `packages/db/src/query-observer.ts`).

**Pourquoi.** Les réclamations d'expédition mettaient en production jusqu'à 5 s, sans que rien ne
dise si le temps passait en base, à attendre un verrou ou à calculer : en local, elles prennent
moins de 200 ms. Drizzle n'a pas de crochet qui donne la durée d'une requête (son `logger` est
appelé avant l'envoi) et un outil de traçage (OpenTelemetry) serait un service de plus à
héberger. L'enveloppe touche des classes internes de Drizzle : une mise à jour qui les renomme
casse le comptage (les tests de `monitoring.test.ts` avec PGlite, et de `concurrency.test.ts` avec
Postgres dans la CI, le signalent), jamais les requêtes elles-mêmes.

## Décompte des expéditions enregistré à la réclamation

**Choix.** Une expédition réclamée enregistre, avec son résultat, son nombre de rencontres, de
captures et de chromatiques croisés mais pas capturés (`encounter_count`, `captured_count`,
`missed_shiny_count`, `expeditionTally` de `game-core`). Fiche Dresseur et télémétrie additionnent
ces colonnes ; la migration 0200 les a remplies pour les expéditions déjà réclamées. Le fond
d'ombres du jeu lit la vitrine seule (`GET /api/trainer-card/featured`), retouchée sur place après
une évolution ou un transfert (`patchPokemon`, `applyTransfer`).

**Pourquoi.** La Fiche Dresseur relisait le résultat JSON de toutes les expéditions du joueur
(jusqu'à 200 rencontres chacune) pour compter ses captures : un coût qui grandit avec chaque
expédition (307 ms en moyenne en production le 4 décembre). Et le fond d'ombres, présent sur
toutes les pages, la gardait chargée pour sa seule vitrine : chaque action qui fait avancer le
joueur la relançait. Une statistique cumulée se compte quand l'événement a lieu, pas en relisant
l'historique.

## Toute clé étrangère vers un Pokémon a son index

**Choix.** Les colonnes qui référencent `pokemon.id` (`eggs.parent_a_id`, `parent_b_id`,
`hatched_pokemon_id`, `fossil_revivals.pokemon_id`, `daycare_slots.parent_a_id`, `parent_b_id`,
`assistants.pokemon_id`) ont chacune un index, partiel (`is not null`) pour celles qui peuvent être
nulles (migration 0202). `db-constraints.test.ts` refuse une nouvelle clé étrangère vers `pokemon`
sans index.

**Pourquoi.** Postgres n'indexe que la colonne référencée, pas celle qui référence. À chaque
Pokémon supprimé, il cherche les lignes à mettre à `null` (ou à supprimer) dans chaque table qui
le référence : sans index, un parcours complet de la table. Le transfert supprime ses Pokémon en
une requête, mais ces vérifications ont lieu ligne par ligne : 200 Pokémon transférés au retour
d'une expédition faisaient 600 parcours de `eggs`, qui garde les œufs éclos de tous les joueurs.
C'était la cause des réclamations d'expédition lentes (seulement avec le transfert automatique) et
des transferts lents du PC, qui grandissait avec le nombre d'œufs du jeu. Le temps de ces
vérifications est compté dans le `DELETE`, sans apparaître comme une requête à part.

## Casino : machine à sous à 97 %, cases indépendantes, jetons à part

**Choix.** Onglet `casino` (Bâtiments), débloqué par la victoire contre Blanche (3e arène de
Johto, `tabUnlocks.casino`, migration 0205). Les jetons sont un compteur à part
(`player_profiles.casino_coins`, `CHECK >= 0`) : 20 offerts une seule fois, récupérés par un bouton
(`POST /api/casino/welcome`, verrou `casino_opened_at`), puis 1 000 ₽ le jeton, sans revente. La
machine joue toujours les cinq lignes (haut, milieu, bas, deux diagonales) pour une mise de 1, 5 ou
10 jetons ; chacune des neuf cases est tirée **indépendamment** selon le poids de son symbole, et une
ligne de trois symboles identiques rapporte mise × gain du symbole. Le serveur tire chaque partie
avec une graine neuve (`spinSlots`) et crédite le gain dans la même transaction que la mise ; le
jeu anime les rouleaux puis s'arrête sur la grille reçue. Réglages par défaut (poids / gain) :
7 1 / 150, Maxi Pépite 2 / 10, Gros Champi 3 / 6, Super Ball 6 / 3, Baie Nanana 8 / 1, soit
exactement 97 % des mises rendues. Les symboles sont des objets du jeu : Maxi Pépite et Gros
Champi (artefacts des souterrains) ont remplacé Porygon et Pikachu (migration 0208 : le Pokémon à
gagner reste un lot, pas un symbole), la Super Ball la Poké Ball (0209). Lots
(`balance.casino.prizes`) : Porygon N. 5 à 1 000 jetons (tiré comme un sauvage, Charme Chroma
compris, origine `casino`), Super Bonbon à 10, Aromates à 50, sans limite (prix fixés par 0210 :
Porygon 10 000 → 1 000, les autres doublés). Un lot peut avoir une condition de déblocage
(`unlock`, absente = toujours proposé) : Qulbutoké, Kecleon et Motisma, au prix de Porygon, ne sont
proposés qu'une fois Johto, Hoenn ou Sinnoh débloquée (0211, rangés après Porygon par 0212) ; le
serveur renvoie les lots proposés (`prizeIds`) et refuse les autres (`PRIZE_LOCKED`). Les Pokémon
des lots ne se rencontrent nulle part ailleurs : retirés des zones d'expédition par 0213 (avec
l'affinité recalculée du Parc Safari de Hoenn) ; la cohérence du contenu compte les lots du casino
parmi les sources d'une lignée. Un nouveau lot Pokémon suppose de retirer l'espèce des zones.

**Pourquoi.** Des cases indépendantes rendent le taux de retour calculable exactement : une ligne
gagne avec le symbole s à la probabilité p(s)³, et l'espérance s'additionne ligne par ligne même
si les lignes partagent des cases (taux = 5 × Σ p(s)³ × gain(s), `slotReturnRate`). L'admin le
recalcule en direct, et une alerte de cohérence signale une machine qui rendrait 100 % ou plus.
97 % : le joueur perd très légèrement sur la durée (demande de l’utilisateur), avec au moins une ligne
gagnante dans 38 % des parties et le jackpot une partie sur 1 600 environ. Les jetons de bienvenue se récupèrent par une action, pas
à la lecture de l'onglet : une lecture qui écrit perd son message si sa réponse se perd (requête
annulée, page remontée), et le joueur reçoit ses jetons sans le savoir.

## Unys : Noir et Blanc, N en super-boss, fossiles et lot du casino ouverts avec la région

Unys (migrations `0214_unys`, `0216_unys_fossiles_zorua` et `0217_zoroark_hors_expeditions`,
16-17 déc.) suit Sinnoh : même courbe
de PE, de niveaux et d'argent, équipes limitées au Pokédex de la région (les 156 espèces de
Victini à Genesect), Champions à effectif égal. Choix de l'utilisateur :

- **Version Noir et Blanc** : Rachid, Armando et Noa (une seule arène, un dresseur « trio »), puis
  Aloé, Artie, Inezia, Bardane, Carolina, Zhu et Watson ; Conseil 4 (Anis, Pieris, Percila, Kunz)
  et le Maître Goyah. **N** au Château de N après la Ligue, sans dragon légendaire.
- **Boréas et Fulguris fuyards** ; Démétéros, qui les apaise, est une quête classique ouverte
  après les deux. Kyurem demande Zekrom et Reshiram ; Keldeo, les trois mousquetaires.
- **Toutes les quêtes de formes** : un Miroir Sacré par force de la nature (un objet ne donne
  qu'une forme), un Pointeau ADN par forme de Kyurem (chacun demande Kyurem et le héros dont il
  prend l'ADN), la Lame Ointe de Keldeo ; les quatre Modules de Genesect se trouvent dans l'Atelier
  Plasma des souterrains, que leur quête ouvre (comme Motisma et Arceus).
- **Les fossiles d'une région vont aux souterrains, mais seulement une fois la région
  débloquée** (règle pour toutes les régions suivantes) : Plaque aux Profondeurs, Plume aux
  Cavernes Oubliées (fossiles rares, palier 2, 1,5 %), en plus du Désert Délassant (site de
  fouilles). Les souterrains s'ouvrent avec Sinnoh : sans condition, ils auraient donné Carapagos
  et Arkéapti avant Unys. D'où le **butin supplémentaire** d'une zone des souterrains
  (`extraLoot` : table + condition, réglable dans l'admin) : sa table est tirée en plus à chaque
  coup de pioche pour le joueur qui remplit la condition au départ. Ses identifiants ouverts sont
  enregistrés avec la fouille, parmi les zones ouvertes (`tierIds`), comme une zone à condition :
  pas de colonne de plus, et une fouille en cours garde ce qui était ouvert à son départ. Une
  condition par entrée de table aurait touché tous les tirages du jeu (expéditions, dresseurs,
  donjons) pour un besoin propre aux souterrains.
- **Zorua est un lot du casino** (comme Qulbutoké, Kecleon et Motisma : au prix de Porygon, une
  fois Unys débloquée) et ne se rencontre plus en expédition, **pas plus que Zoroark** (migration
  `0217`) : la lignée entière ne s'obtient qu'au casino, comme Qulbutoké et Okéoké, absents des
  zones.

Écarts au modèle :

- **Route 1, Désert Délassant, Kévin et Aloé existaient déjà** (contenu d'essai) : mis à jour
  champ par champ, si l'admin n'y a pas touché ; Bargantua Blanc reste au Désert Délassant, où il
  était déjà.

## Kalos : X et Y, Lysandre en super-boss, un seul objet donné par la quête de Zygarde

Kalos (migration `0233_kalos`, 28 déc.) suit Unys : même courbe de PE, de niveaux et d'argent,
équipes limitées au Pokédex de la région (72 espèces, de Marisson à Volcanion), Champions à
effectif égal, un seul site de fouilles en expédition (Grotte Étincelante ; les douze autres zones rocheuses
ont perdu leurs fossiles avec `0236_fossiles_kalos_un_seul_site`) et les mêmes fossiles dans les
souterrains une fois la région débloquée. Choix de l'utilisateur :

- **Super-boss : Lysandre**, au Repaire Team Flare, après la Ligue (Dianthéa) et 60 % du Pokédex.
- **Lot du casino : Trousselin**, absent des expéditions.
- **Trois quêtes de formes** : Hoopa Déchaîné (Vase Scellé), Floette Éternelle (Fleur Éternelle,
  contre A.Z.), formes de Zygarde. Celle-ci donne le Cube de Zygarde (Forme Parfaite, une forme
  tenue et non une forme de combat comme dans la série) et ouvre le **Nid des Cellules** des
  souterrains, où sont les objets des trois autres formes.
- **Pas de Xerneas Déchaîné** (simple apparence, sans condition) **ni d'Amphinobi Synergie ou de
  Sacha** (plus tard, peut-être) : leurs collections restent impossibles à terminer.

Choix faits au passage :

- **Beaucoup d'anciens Pokémon dans les zones**, comme dans X et Y : 72 espèces ne suffisent pas à
  32 zones sans se répéter. Ils se capturent, mais seuls ceux de Kalos y partent en expédition.
- **Formes d'apparence** : les couleurs de Flabébé et les tailles de Pitrouille se rencontrent en
  expédition. Les motifs de Lépidonille et les coupes de Couafarel en ont été retirés (migration
  `0235_formes_lepidonille_couafarel`, demande de l'utilisateur) : ils se débloqueront autrement, et
  leurs collections ne peuvent pas être terminées en attendant.
- **Plus de Méga-Évolution sauvage** à la Tour Maîtrise (contenu d'essai) : comme ailleurs, elles
  viennent des donjons. Pas de fuyard.
- **Une forme par défaut peut avoir un nom** (`defaultFormName`, `@poke/data`) : Lépidonille et
  Pérégrain ont par défaut le motif Blizzard, Prismillon le motif Floraison. Sans cela, un
  Lépidonille Blizzard devenait un Prismillon Floraison, et Prismillon Blizzard ne s'obtenait pas.
- **Les femelles tiennent leur Méga-Gemme** : Némélios et Mistigrix femelles ont une forme à elles,
  que la règle « forme normale seulement » refusait. Elles la retrouvent sans la gemme. Les deux
  Méga-Mistigrix partagent la Mistigrixite (`femaleMegaForm`), donc un seul donjon.

## Arènes des joueurs : deux renommées Elo, équipe réservée et secrète, Points Combat

**Choix.** Onglet `arenas` (Aventure), débloqué avec Unys (`tabUnlocks.arenas`, migration 0221).
Chaque joueur a au plus une arène (`arenas`, une ligne par propriétaire) : jusqu'à
`balance.arenas.maxTeamSize` Pokémon dans l'ordre, avec leur attaque (`dungeonMove`), ouverte ou
non. Ses Pokémon sont **réservés** (activité `arena`, `pokemonActivities`) tant qu'ils sont dans
l'équipe, ouverte ou fermée : ni expédition, ni combat, ni pension. Le challenger ne voit jamais
l'équipe adverse avant le combat (`ArenaListEntryDto` n'en dit rien) : il ne peut pas s'y
préparer. Le combat reprend le moteur des donjons (`buildArenaSetup` : les Pokémon de l'arène,
avec leurs talents, deviennent les adversaires joués par l'ordinateur, sans météo), figé au
départ (`arena_battles.setup`) ; le serveur rejoue les commandes à la réclamation. L'équipe du
challenger gagne l'XP d'un combat de dresseur et ses K.O. attendent le Centre Pokémon ; pas
d'argent ni de butin. Fuite ou temps écoulé valent défaite.

Deux renommées, chacune avec son classement (`player_profiles.trainer_renown` et
`champion_renown`, vides jusqu'au premier combat, `balance.arenas.startingRenown` sinon) : le
challenger joue sa renommée de dresseur contre la renommée de champion du propriétaire, en Elo
(`renownWinChance`, coefficient `renownK`, au moins 1 point, plancher 0). Le vainqueur gagne ce
que le vaincu perd. Une victoire rapporte aussi des Points Combat :
`battlePoints × 2 × (1 − chance de victoire)`, de 0 à 2 fois le réglage selon l'écart.
Limites contre le farm : pas sa propre arène, `cooldownMinutes` entre deux combats d'arène, `sameArenaHours` avant de
redéfier la même arène, Points Combat d'autant plus faibles que l'arène est faible. Le
propriétaire est prévenu par le journal de son arène (pastille de l'onglet) et par une
notification (`arenas` dans les réglages des notifications, `arena_battles.champion_notified_at`).
Les Points Combat se dépensent dans l'onglet Combat de la Boutique : un article de la boutique a
sa monnaie (`shop_entries.currency`, `money` par défaut). Les articles en PC (catégorie `combat`,
migration 0223 : Aromates, Pilule et Patch Talent, Capsule d'Argent, objets tenus sauf les
Plaques) ne comptent pas dans le prix de revente suggéré ni dans le contrôle « revendu plus cher
qu'acheté » (`lowestUnitPrice`) : leur prix n'est pas en Poké Dollars.
Tant que l'onglet des arènes est verrouillé, ces articles sont cachés (`shopEntryStatus`,
game-core) : ni « Nouveau ! » sur la Boutique, ni achat possible.

**Pourquoi.** Une seule renommée ne marche pas : un joueur qui ne fait qu'attaquer garderait une
cote de départ (ou nulle) et fausserait les gains de tous les champions qu'il affronte. Avec deux
jauges, chaque combat oppose deux cotes qui mesurent la même chose des deux côtés (l'attaque
contre la défense), et le calcul Elo reste juste. L'équipe réservée empêche de vider son arène le
temps d'un combat et de la regarnir ensuite ; l'équipe secrète oblige à composer une équipe solide
plutôt qu'un contre parfait. Les Points Combat suivent la force de l'arène pour qu'aucune arène
faible ne serve de source de points.
Les profils secondaires (bêta) d'un même compte peuvent s'affronter : demande de l'utilisateur,
pour essayer les arènes seul ; ces profils disparaîtront après la bêta, et la règle avec eux.

## Équipes enregistrées : une fenêtre du PC, plus un onglet

Les équipes enregistrées se gèrent dans une fenêtre ouverte par le bouton « Équipes Pkmn » du PC
(`features/pc/teams/`), à côté de « Gérer les étiquettes » ; l'onglet `teams` a quitté
`MENU_TABS`. La migration 0226 retire `teams` des groupes du menu et des conditions de
déblocage enregistrés en base (sinon l'intégrité du contenu signalerait un onglet inconnu). Le
contenu de la fenêtre n'est monté qu'ouverte : une équipe en cours non enregistrée est perdue à
la fermeture, comme en quittant l'ancien onglet.

**Pourquoi.** Demande de l'utilisateur : une entrée de menu de moins. Composer une équipe, c'est
parcourir le PC avec ses filtres : la fenêtre reprend la même grille (`usePcBrowser`), à l'endroit
où le joueur range déjà ses Pokémon.

## Formes et évolutions selon le sexe

Une espèce qui a une forme `<espèce>-female` (Viskuse, Moyade, Némélios, Mistigrix…) a
l'apparence de son sexe : `generatePokemon` donne la forme femelle à une femelle, et une femelle
à qui demande la forme femelle (rencontre « Viskuse Femelle ») ; l'œuf ne transmet plus la forme
femelle de la mère, le petit prend celle de son sexe à l'éclosion (`eggOf`, `resolveEgg`).
`evolutionOptions` reçoit le sexe du Pokémon (PC, Sac, serveur) : il écarte les évolutions dont
tous les détails PokéAPI exigent l'autre sexe (`evolutionGender` : Cheniti → Cheniselle femelle,
→ Papilord mâle ; Apitrini, Kirlia, Stalgamin) et met la cible dans la forme du sexe. Sans sexe
(Wiki, Pokédex, admin), toutes les évolutions restent, avec « · femelle » ou « · mâle » dans les
arbres. Le sexe exigé vient de PokéAPI, pas des surcharges de l'admin. Les Pokémon déjà capturés
gardent leur forme. La migration 0227 retire Tritosor, Haydaim et Moyade des zones et Paragruel
(qui n'évolue pas de Bargantua dans le jeu) de la collection de Bargantua.

**Pourquoi.** Demande de l'utilisateur (17 décembre) : un Cheniti mâle de n'importe quelle cape
évolue en Papilord, une femelle en Cheniselle de sa cape ; un Viskuse évolue en Moyade de son
sexe, et un œuf a la forme de son sexe. Lire le sexe exigé dans PokéAPI plutôt que de l'ajouter
aux méthodes d'évolution évite de changer le schéma du contenu et les surcharges enregistrées.

## Formes de combat : prises en combat, comptées comme capturées

Morphéo, Ceriflor, Darumacho (normal et de Galar), Meloetta et Exagide changent de forme pendant
un combat en temps réel. Les règles sont celles de la série : une table fixe, `BATTLE_FORM_RULES`
(`@poke/content`, par nom PokéAPI de la forme de départ), que ni l'admin ni la base ne modifient,
placée là pour que le contrôle de cohérence des collections sache que ces formes s'obtiennent ; le
déroulement est dans `game-core/dungeon/forms.ts`. Morphéo prend
la forme de la météo du combat (soleil, pluie, grêle ; rien dans le sable), Ceriflor celle du
soleil, Darumacho avec le talent Mode Transe passe en Transe à la moitié de ses PV ou moins et en
sort au-dessus, Meloetta a une chance sur 4 de changer de forme après chacune de ses attaques.
Exagide a besoin de son talent Déclic Tactique (effet `stanceChange`, migration 0239) : il passe en
Assaut après avoir reçu une attaque et en Parade après en avoir lancé une, s'il n'y est pas déjà
(demande de l'utilisateur, 28 décembre ; dans la série, il passe en Assaut juste avant de frapper et
revient en Parade avec Bouclier Royal, une capacité que le jeu n'a pas). Il frappe donc en Assaut dès
qu'il a été touché, et encaisse le coup suivant en Parade ; deux coups reçus de suite, le second
l'est en Assaut. Le Gaz Inhibiteur fige sa forme, comme celle de Darumacho.

À la mise en place, `withBattleForms` calcule chaque forme (types, statistiques au même niveau,
IV et nature) dans `DungeonFighter.battleForms` ; l'objet tenu, les talents et le renfort d'un
légendaire s'y appliquent comme aux statistiques du Pokémon (`mapBattleFormStats`). La
simulation garde la forme de chaque combattant (`state.forms`, `state.enemyForm`) et émet un
événement `form` à chaque changement ; un Pokémon qui quitte le terrain reprend sa forme de
départ. La météo étant fixe pendant tout le combat, Morphéo et Ceriflor changent de forme à leur
entrée. Le tirage de Meloetta vient après tous ceux de l'attaque et n'existe que pour elle, le changement
d'Exagide n'en demande aucun : les
autres combats enregistrés se rejouent à l'identique. Les PV max ne changent pas (mêmes PV de
base). Le type d'attaque suit la forme (le type de même rang : Psy devient Combat chez Meloetta,
Normal devient Feu chez Morphéo Solaire ; un type que la forme garde reste), la catégorie suit la
meilleure statistique offensive de la forme si elle diffère (Darumacho Transe attaque en spécial).
Les adversaires changent de forme aussi. Morphéo, Ceriflor et Meloetta n'ont pas besoin d'un
talent (un Pokémon tout juste capturé n'en a pas), Darumacho et Exagide si.

À la réclamation d'un combat (donjon, dresseur, légendaire, arène), `reachedBattleForms` rejoue
le combat si un membre de l'équipe peut changer de forme et passe les formes prises à
`recordPokedex` comme des formes capturées (chromatiques si le Pokémon l'est) : les collections
« Formes de combat » se remplissent sans nouvelle table. Un combat lancé avant cette version n'a
pas de `battleForms` et se rejoue comme avant.

**Pourquoi.** Demande de l'utilisateur (17 décembre) : ces formes n'étaient pas accessibles ; les
obtenir en combattant dans les bonnes conditions, avec les types et les statistiques de la forme
(choix de l'utilisateur), et le sprite du combat qui suit la forme. Une règle par espèce plutôt
qu'un champ de contenu : ce sont quatre mécaniques de la série, sans réglage à faire dans l'admin.
La forme Transe de Galar fait partie de la collection de Darumacho mais Darumacho de Galar ne
s'obtient pas encore : la collection reste incomplète jusqu'à Galar.

## Centre Pokémon : soins courts avant le premier badge

Tant que le joueur n'a gagné aucun badge (toutes régions confondues, `earnedBadges`), les soins
au Centre durent `balance.center.beginnerHealMinutes` (2 min par défaut) au lieu de
`healMinutes` (30 min) ; les talents s'appliquent ensuite comme d'habitude (`baseHealMinutes`
puis `healMinutes` dans `game-core/center.ts`). La durée est fixée au dépôt : un Pokémon déposé
juste avant le premier badge garde ses soins courts.

**Pourquoi.** Demande de l'utilisateur (18 décembre) : un joueur qui tente un combat au tout
début et perd avec son seul Pokémon ne doit pas rester bloqué une demi-heure. Un réglage de
contenu (valeur par défaut dans le schéma, modifiable dans l'admin) plutôt qu'une constante.

## Référencement : une page HTML par adresse, le jeu en ancres

**Choix.** Chaque page qui a sa propre adresse (`SITE_PAGES`, `apps/web/src/lib/site-pages.ts`)
reçoit au build son fichier HTML, avec son titre, sa description et son adresse de référence
(`site-pages-plugin.ts`) ; Caddy le sert sans l'extension, et toute autre adresse répond un vrai 404. `www` ramène au domaine nu, l'admin s'exclut des moteurs de recherche (`X-Robots-Tag`). Un résumé
du jeu est écrit dans le `<noscript>` de l'accueil.

**Pourquoi.** Audit du 29 décembre : le jeu était introuvable. Le serveur répondait la même page
vide, code 200, à toute adresse (`robots.txt` compris), et `https://www.dexpedition.fr` échouait.
Le `<noscript>` plutôt qu'un texte dans `#root` : un joueur ne voit pas passer la présentation
avant son jeu, et le script de thème (donc l'empreinte de la CSP) ne change pas.

**Prix.** Une page oubliée dans `SITE_PAGES` marche en développement mais pas en production. Le wiki
(`#wiki/…`, réservé aux comptes) reste invisible des moteurs : l'ouvrir demanderait de vraies
adresses lisibles sans session, et rendrait le jeu nettement plus visible des ayants droit.
