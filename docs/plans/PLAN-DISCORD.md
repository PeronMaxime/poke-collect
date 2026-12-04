# Plan du serveur Discord de Dexpedition

Rédigé le 24 novembre 2026. Objectif : un serveur où la communauté échange sur le jeu et sur
d'autres sujets, avec les annonces et les mises à jour, une section pour promouvoir les guildes,
un règlement à valider avant d'accéder au reste, et une place réservée aux salons qui seront
connectés au jeu plus tard.

Le dépôt est public : ce fichier ne contient ni jeton, ni lien d'invitation, ni identifiant de
serveur.

## Points ouverts

- [ ] Créer le serveur et activer la Communauté (paramètres du serveur).
- [ ] Définir ce qu'est un **VIP** (donateurs ? premiers joueurs ? gagnants d'événements ?)
      avant de donner le rôle.
- [ ] Créer le bot de configuration et lancer le script (voir « Mise en place »).
- [ ] Installer un bot à boutons (Carl-bot ou Sapphire) pour le bouton « J'accepte le
      règlement ».
- [ ] Régler la sécurité : niveau de vérification, A2F de la modération, AutoMod, mode lent.
- [ ] Retirer le bot de configuration ou régénérer son jeton.
- [ ] Plus tard : lien d'invitation dans le jeu (en-tête et wiki), publication automatique du
      journal des nouveautés.

## 1. Rôles

Un rôle Discord n'agit que sur les rôles placés **en dessous** de lui : l'ordre compte. Du plus
haut au plus bas :

| Rôle                    | Permissions                                                                             | Accès en plus                                               |
| ----------------------- | --------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| **Admin**               | Administrateur (1 ou 2 personnes au maximum)                                            | Tout                                                        |
| **Modérateur**          | Gérer les messages et les fils, exclure temporairement, expulser, bannir, voir les logs | Catégorie Équipe                                            |
| _Rôles des bots_        | Placés ici, sinon ils ne peuvent pas donner les rôles du dessous                        |                                                             |
| **Créateur de contenu** | Aucune permission de modération                                                         | Publie dans #vos-contenus, salon des créateurs              |
| **VIP**                 | Aucune permission de modération                                                         | Salon VIP                                                   |
| **Bêta-testeur**        | Aucune permission de modération                                                         | Catégorie Bêta                                              |
| **Joueur**              | Lire et écrire                                                                          | Tout le serveur public ; donné à l'acceptation du règlement |
| @everyone               | Ne voit que #règlement                                                                  |                                                             |

Rôles de notification facultatifs, que chacun s'attribue dans #rôles : `@Annonces`,
`@Mises à jour`, `@Événements`. On prévient ainsi ceux qui le veulent sans mentionner
`@everyone`.

## 2. Salons

```
📌 ACCUEIL                      (visible par @everyone)
   #règlement                   lecture seule, bouton « J'accepte »

📢 INFORMATIONS                 (lecture seule pour les joueurs)
   #annonces                    salon de type Annonce
   #mises-à-jour                le journal des nouveautés
   #statut-du-jeu               maintenances, incidents
   #événements
   #rôles                       choix des notifications

💬 COMMUNAUTÉ
   #bienvenue-et-présentations
   #général
   #captures-et-shinys          captures d'écran du jeu
   #pokémon                     la licence en général
   #hors-sujet
   #vos-contenus                tout le monde lit, seuls les créateurs publient
   🔊 Salon vocal 1 / Salon vocal 2

🎮 DEXPEDITION
   #entraide                    forum, étiquettes : Expéditions, Donjons, Quêtes, Pension…
   #stratégies                  forum
   #suggestions                 forum, étiquettes : À l'étude / Acceptée / Refusée
   #bugs                        forum, étiquettes : Nouveau / Confirmé / Corrigé

🛡️ GUILDES
   #recrutement                 forum : un post par guilde, étiquettes Ouverte / Sur candidature / Complète
   #cherche-une-guilde

🧪 BÊTA                         (Bêta-testeur et plus)
   #bêta-annonces / #bêta-retours / #bêta-bugs

⭐ VIP                           (VIP et plus)
   #salon-vip

🎥 CRÉATEURS                    (Créateur de contenu et plus)
   #coulisses-créateurs         accès anticipé, ressources

🔒 ÉQUIPE                       (Modérateur et Admin)
   #modération / #logs / #admin

🚧 CONNECTÉ AU JEU              (cachée pour l'instant, voir partie 5)
```

- **#recrutement en forum** : chaque guilde a son propre fil, qu'elle met à jour, et le salon ne
  devient pas un mur de publicités. Règle : un post par guilde, remonté au maximum une fois par
  semaine.
- **#bugs** : la description précise que les failles de sécurité se signalent en message privé à
  un admin, jamais en public (voir `docs/SECURITE.md`).

## 3. Validation du règlement

1. **Paramètres → Activer la Communauté**, nécessaire aux salons Annonce et aux forums.
   #règlement est le salon des règles.
2. Sur chaque catégorie sauf Accueil : `@everyone` → _Voir le salon_ **refusé**, `Joueur` →
   _Voir le salon_ **autorisé**, puis synchroniser les salons avec leur catégorie.
3. Dans #règlement, un bot à boutons (Carl-bot ou Sapphire, gratuits) publie le règlement avec
   un bouton **« J'accepte le règlement »** qui donne le rôle Joueur. Un bouton demande un bot
   actif en permanence : le script de configuration ne peut pas le faire. Plus tard, ce pourra
   être le bot de Dexpedition.
4. **Ne pas activer l'Onboarding natif** : il exige des salons visibles par `@everyone`, ce qui
   est incompatible avec cette validation.

Sécurité du serveur :

- niveau de vérification **Moyen** (compte Discord de plus de 5 minutes) ;
- **A2F obligatoire pour la modération** ;
- **AutoMod** natif (spam, mentions en masse, liste de mots) ;
- mode lent de 5 s sur #général.

Règlement proposé :

> 1. Respect de tous : pas d'insultes, de harcèlement ni de discrimination.
> 2. Pas de spam ni de publicité hors des salons prévus (les guildes vont dans #recrutement).
> 3. Pas de contenu choquant, NSFW ou illégal.
> 4. Ne partage pas d'informations personnelles, ni les tiennes ni celles des autres.
> 5. Pas de triche, d'automatisation ni de vente de comptes. Une faille se signale en privé à
>    l'équipe, jamais en public.
> 6. Utilise le bon salon : l'entraide dans #entraide, les bugs dans #bugs.
> 7. Les décisions de la modération se discutent en privé, pas dans les salons publics.
> 8. Les [Conditions d'utilisation de Discord](https://discord.com/terms) s'appliquent (13 ans
>    minimum).

## 4. Mise en place

Le lien d'invitation ne permet que de rejoindre le serveur, pas de le configurer. Deux façons de
tout créer :

**Script passant par un bot (retenu).** Un script Node appelle l'API de Discord pour créer d'un
coup les rôles dans le bon ordre, les catégories, les salons, les forums avec leurs étiquettes et
les permissions. Il saute ce qui existe déjà, on peut donc le relancer après une modification.
Il ne sert qu'une fois : il vit hors du dépôt, sauf s'il devient la base du futur bot du jeu.

1. Sur le [portail développeur de Discord](https://discord.com/developers/applications) :
   créer une application, puis un bot, et copier son jeton.
2. Inviter ce bot sur le serveur avec la permission Administrateur, le temps de la
   configuration.
3. Activer la Communauté à la main (Discord l'exige ; les forums en ont besoin).
4. Mettre le jeton dans une variable d'environnement du terminal, **jamais dans le chat ni dans
   le dépôt**, puis lancer le script.
5. Une fois terminé : retirer le bot du serveur ou régénérer son jeton.

**Pilotage de Discord dans Chrome (écarté).** Possible avec l'extension Claude in Chrome, mais
des dizaines de salons et de permissions à régler un par un : lent, fragile, difficile à
vérifier.

Restent à la main dans les deux cas : le bot à boutons du règlement et les réglages de sécurité.

## 5. Salons connectés au jeu (plus tard)

La catégorie reste cachée tant que les mécaniques n'existent pas. Idées :

- **Liaison de compte Discord ↔ Dexpedition** : rôle « Dresseur vérifié » et rôle de sa guilde
  donnés automatiquement.
- **Salon privé par guilde**, créé automatiquement pour les membres liés.
- **#exploits** : fil automatique des shinys et légendaires capturés, des badges et des Maîtres
  battus.
- **#classements** : classement de la semaine publié automatiquement, avec les coffres de guilde
  de fin de période.
- **#mises-à-jour automatique** : chaque mise en production publie sa ligne du journal des
  nouveautés (`RELEASES`, `apps/web/src/pages/releases.ts`).

À anticiper côté code :

- liaison par OAuth2 Discord avec la seule permission `identify`, **séparée de la connexion**
  (la connexion Discord n'est pas activée en production) ;
- publications envoyées par l'API vers des webhooks réglés dans l'admin, en tâche de fond,
  jamais dans une `playerTransaction` ;
- un joueur n'apparaît dans un fil public que s'il l'a accepté (option dans les Réglages).
