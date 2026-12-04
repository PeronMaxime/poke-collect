import type { PlayerErrorCode } from '@poke/shared';
import { ApiError } from '../api';

/**
 * Messages d'erreur du jeu : un texte par code du catalogue (`@poke/shared`, `errors.ts`).
 *
 * Un nouveau code de refus côté serveur s'ajoute ici, dans `GAME_ERRORS` : TypeScript signale tout code du catalogue sans message.
 */

/** Codes fabriqués par le jeu lui-même, sans réponse de l'API (voir `lib/api.ts`). */
type ClientErrorCode = 'NETWORK' | 'TIMEOUT' | 'HTTP_429' | 'HTTP_502' | 'HTTP_503' | 'HTTP_504';

/**
 * Message de chaque refus. Le type oblige à en écrire un pour tout code du catalogue
 * (`PLAYER_ERROR_CODES`, `@poke/shared`) : un code ajouté côté serveur ne compile pas sans lui.
 */
const GAME_ERRORS: Record<PlayerErrorCode | ClientErrorCode, string> = {
  NO_FREE_SLOT: 'Tous tes emplacements sont occupés.',
  POKEMON_BUSY:
    'Un de ces Pokémon est déjà occupé (expédition, combat, donjon, pension ou assistant).',
  NO_ASSISTANT: 'Aucun assistant à libérer.',
  NO_SUCH_SLOT: 'Cette place n’est pas encore débloquée.',
  ZONE_LOCKED: 'Cette zone n’est pas encore débloquée.',
  TEAM_INVALID: 'L’équipe ne remplit pas les conditions de la zone.',
  NOT_FINISHED: 'L’expédition n’a pas encore atteint sa durée minimum.',
  ALREADY_CLAIMED: 'Déjà récupéré.',
  ALREADY_FINISHED: 'Il ne reste plus qu’à récupérer le résultat.',
  STOCK_CHANGED: 'Ton inventaire a changé, réessaie.',
  INVALID_FAVORITE: 'Ce Pokémon ne peut pas être ton favori : capture-le d’abord.',
  INVALID_STARTER: 'Ce starter n’est pas disponible.',
  REGION_LOCKED: 'Cette région n’est pas encore débloquée.',
  REGION_NOT_FOUND: 'Région introuvable.',
  SAME_POKEMON: 'Choisis deux Pokémon différents.',
  NOT_A_BREEDING_ITEM: 'Cet objet n’a pas d’effet en pension.',
  ITEM_MISSING: 'Tu n’as plus cet objet.',
  NO_EGG_READY: 'Aucun œuf n’est prêt.',
  INCUBATOR_FULL: 'La couveuse est pleine : fais d’abord éclore des œufs.',
  EGG_NOT_FOUND: 'Cet œuf n’est plus dans le sac.',
  EGG_NOT_INCUBATED: 'Cet œuf n’est plus dans la couveuse.',
  EGG_READY: 'Cet œuf est prêt : fais-le éclore.',
  ALREADY_COLLECTED: 'Ces œufs ont déjà été ramassés.',
  DAYCARE_EMPTY: 'Cette pension est vide.',
  PARENT_MISSING: 'Un des parents a disparu.',
  POKEMON_LOCKED: 'Les favoris ne peuvent pas être transférés.',
  POKEMON_LEGENDARY: 'Les Pokémon légendaires et fabuleux ne peuvent pas être transférés.',
  LAST_POKEMON: 'Tu dois garder au moins un Pokémon.',
  NOT_RELEASABLE: 'Seul le dernier légendaire capturé d’une quête réclamée peut être relâché.',
  LEGENDARY_BATTLE_RUNNING:
    'Un combat légendaire de cette quête est en cours (ou attend ta Ball) : termine-le d’abord.',
  NOT_ENOUGH_CANDIES: 'Pas assez de Bonbons.',
  MAX_LEVEL: 'Ce Pokémon est déjà au niveau maximal.',
  POKEMON_KO: 'Un de ces Pokémon est K.O. : soigne-le d’abord au Centre Pokémon.',
  POKEMON_HEALING: 'Un de ces Pokémon est en soins au Centre Pokémon.',
  POKEMON_NOT_KO: 'Ce Pokémon n’est pas K.O.',
  CENTER_FULL: 'Le Centre Pokémon n’a plus assez de place.',
  NOT_A_REVIVE: 'Cet objet ne ranime pas les Pokémon.',
  TRAINER_LOCKED: 'Ce dresseur n’est pas encore accessible.',
  TRAINER_DEFEATED: 'Tu as déjà battu ce dresseur.',
  TRAINER_COOLDOWN: 'Ce dresseur se repose : reviens plus tard.',
  BATTLE_BUSY: 'Tu affrontes déjà un dresseur : termine ce combat d’abord.',
  BATTLE_FINISHED: 'Le combat est déjà terminé.',
  BATTLE_NOT_FOUND: 'Ce combat n’existe plus.',
  NOT_ENOUGH_MONEY: 'Tu n’as pas assez de Poké Dollars.',
  ENTRY_LOCKED: 'Cet article n’est pas encore débloqué.',
  NOT_ON_SALE: 'Cet article n’est plus en vente.',
  LIMIT_REACHED: 'Limite d’achat atteinte pour cet article.',
  SHOP_ENTRY_NOT_FOUND: 'Cet article n’existe plus.',
  ITEM_NOT_FOUND: 'Cet objet n’existe plus.',
  NOT_SELLABLE: 'Cet objet ne peut pas être vendu.',
  NOT_ENOUGH_ITEMS: 'Tu n’as pas autant de cet objet.',
  EVOLUTION_NOT_FOUND: 'Ce Pokémon ne peut pas évoluer ainsi.',
  EVOLUTION_NOT_READY: 'Les conditions d’évolution ne sont pas remplies.',
  POKEMON_CHANGED: 'Ce Pokémon a changé entre-temps, réessaie.',
  POKEMON_MEGA: 'Retire d’abord l’objet que tient ce Pokémon (Méga-Gemme, objet de forme) au PC.',
  ALREADY_MEGA: 'Ce Pokémon tient déjà une Méga-Gemme ou un objet de forme.',
  NOT_MEGA: 'Ce Pokémon ne tient ni Méga-Gemme ni objet de forme.',
  NOT_A_MEGA_STONE: 'Cet objet n’est ni une Méga-Gemme ni un objet de forme.',
  WRONG_MEGA_STONE: 'Cet objet ne convient pas à ce Pokémon.',
  NOT_A_HELD_ITEM: 'Cet objet ne se tient pas pour un bonus.',
  CANNOT_HOLD_ITEM: 'Ce Pokémon ne peut pas tenir cet objet.',
  NO_HELD_ITEM: 'Ce Pokémon ne tient aucun objet.',
  HELD_ITEM_MAX_LEVEL: 'Cet objet est déjà au niveau maximal.',
  POKEMON_NOT_FOUND: 'Ce Pokémon n’existe plus.',
  TRAINER_NOT_FOUND: 'Aucun dresseur ne porte ce nom.',
  REWARD_NOT_FOUND: 'Cette récompense n’existe plus.',
  REWARD_LOCKED: 'Cette récompense n’est pas encore débloquée.',
  NOT_IN_MUSEUM: 'Le Musée n’expose pas cet objet.',
  ALREADY_DEPOSITED: 'Cet objet est déjà exposé au Musée.',
  QUEST_NOT_FOUND: 'Cette quête n’existe plus.',
  QUEST_NOT_COMPLETED: 'Cette quête n’est pas encore terminée.',
  QUEST_NOT_CLAIMED: 'Réclame d’abord la récompense de la quête.',
  QUEST_POKEMON_CAUGHT: 'Le légendaire de cette quête est déjà capturé.',
  QUEST_POKEMON_ROAMING:
    'Ce légendaire est un fuyard : il se trouve dans les expéditions, pas en combat légendaire.',
  LEGENDARY_AWAITS_BALL: 'Le Pokémon vaincu attend ta Ball : lance-la d’abord.',
  LEGENDARY_COOLDOWN: 'Le légendaire s’est retiré : retente le combat un peu plus tard.',
  NOTHING_TO_CAPTURE: 'Aucun légendaire vaincu n’attend de Ball.',
  NOT_A_BALL: 'Cet objet n’est pas une Ball.',
  NO_EFFECT: 'Cet objet n’aurait aucun effet sur ce Pokémon.',
  CHOICE_REQUIRED: 'Choisis d’abord la statistique ou le talent.',
  NOT_USABLE_ON_POKEMON: 'Cet objet ne s’utilise pas sur un Pokémon.',
  NOT_A_FOSSIL: 'Cet objet ne peut pas être restauré au Laboratoire.',
  LABORATORY_FULL: 'Toutes les places du Laboratoire sont occupées.',
  NO_FOSSIL_READY: 'Aucun fossile n’est encore restauré.',
  FOSSIL_NOT_FOUND: 'Ce fossile n’est plus au Laboratoire.',
  FOSSIL_ALREADY_REVIVED: 'Ce fossile est déjà restauré : récupère le Pokémon.',
  NOT_A_BATTLE_ITEM: 'Cet objet ne s’utilise pas en combat.',
  NOT_A_SUMMON_ITEM: 'Cet objet n’invoque aucun Pokémon.',
  FULL_HP: 'Ce Pokémon a déjà tous ses PV.',
  ITEM_COOLDOWN: 'Cette baie se recharge : attends quelques secondes.',
  NOT_PLANTABLE: 'Cet objet ne se plante pas à la ferme.',
  PLOT_TAKEN: 'Cette parcelle est déjà plantée.',
  PLOT_EMPTY: 'Cette parcelle est vide.',
  BERRY_ALREADY_RIPE: 'Cette baie est mûre : récolte-la.',
  NO_BERRY_READY: 'Aucune baie n’est encore mûre.',
  ASSISTANT_WRONG_TYPE: 'Ce Pokémon n’a pas le type demandé pour ce poste.',
  NOT_A_DIGGER: 'Seuls les Pokémon de type Sol creusent dans les souterrains.',
  DIG_TEAM_SIZE: 'Trop de Pokémon pour la galerie, ou un même Pokémon choisi deux fois.',
  INVALID_DURATION: 'Cette durée de fouille n’est pas possible.',
  INVALID_DIG_ROUTE: 'Ce parcours passe par une zone encore fermée.',
  GALLERY_BUSY: 'Des Pokémon creusent déjà dans la galerie.',
  NO_DIG_READY: 'Aucune fouille n’est encore terminée.',
  DIG_NOT_FOUND: 'Cette fouille n’existe plus.',
  ASSISTANT_NO_ABILITY: 'Le talent de ce Pokémon n’agit pas à ce poste.',
  TAG_NOT_FOUND: 'Cette étiquette n’existe plus.',
  TOO_MANY_TAGS: 'Tu as atteint le nombre maximal d’étiquettes.',
  TEAM_NOT_FOUND: 'Cette équipe n’existe plus.',
  TOO_MANY_MEGAS: 'Un seul Pokémon Méga-Évolué par équipe.',
  TOO_MANY_TEAMS: 'Tu as atteint le nombre maximal d’équipes.',
  POKEMON_IN_OTHER_TEAM: 'Un de ces Pokémon fait déjà partie d’une autre équipe.',
  DUNGEON_NOT_FOUND: 'Ce donjon n’existe plus.',
  DUNGEON_LOCKED: 'Ce donjon n’est pas encore ouvert.',
  TAB_LOCKED: 'Cette partie du jeu n’est pas encore débloquée.',
  DUNGEON_COOLDOWN: 'Ce donjon se referme pour l’instant : reviens plus tard.',
  DUNGEON_BUSY: 'Tu explores déjà un donjon.',
  DUNGEON_FINISHED: 'Le combat est déjà terminé.',
  DUNGEON_RUN_NOT_FOUND: 'Cette tentative n’existe plus.',
  MEMBER_KO: 'Ce Pokémon est K.O.',
  MEMBER_ACTIVE: 'Ce Pokémon est déjà au combat.',
  MEMBER_RECALLED: 'Ce Pokémon vient d’être rappelé : il ne peut pas encore revenir.',
  NOT_IN_GUILD: 'Tu ne fais partie d’aucune guilde.',
  ALREADY_IN_GUILD: 'Tu fais déjà partie d’une guilde.',
  GUILD_NOT_FOUND: 'Cette guilde n’existe plus.',
  GUILD_FULL: 'Cette guilde est complète.',
  GUILD_COOLDOWN: 'Tu as quitté une guilde il y a peu : patiente avant d’en rejoindre une autre.',
  GUILD_NAME_TAKEN: 'Ce nom de guilde est déjà pris.',
  GUILD_FORBIDDEN: 'Ton rôle dans la guilde ne le permet pas.',
  REQUEST_NOT_FOUND: 'Cette candidature n’existe plus.',
  MEMBER_NOT_FOUND: 'Ce dresseur n’est pas membre de la guilde.',
  MESSAGE_NOT_FOUND: 'Ce message n’existe plus.',
  NOT_A_CHEST: 'Cet objet n’est pas un coffre.',
  CHEST_EMPTY: 'Ce coffre ne contient encore rien pour toi : progresse dans le jeu.',
  EXPEDITION_NOT_FOUND: 'Cette expédition n’existe plus.',
  ZONE_NOT_FOUND: 'Cette zone n’existe plus.',
  NOT_A_BERRY: 'Cet objet n’est pas une baie utilisable en expédition.',
  NO_LINEAGE: 'Ce Pokémon ne reçoit pas de Bonbons.',
  CANNOT_TARGET_SELF: 'Tu ne peux pas faire cela à toi-même.',
  NO_PROFILE: 'Crée d’abord ton dresseur.',
  NO_STARTER: 'Choisis d’abord ton premier Pokémon.',
  STARTER_ALREADY_CHOSEN: 'Tu as déjà choisi ton premier Pokémon.',
  PROFILE_EXISTS: 'Ton profil existe déjà.',
  PROFILE_NOT_FOUND: 'Ce profil n’existe plus.',
  TOO_MANY_PROFILES: 'Tu as atteint le nombre maximal de parties.',
  TRAINER_NAME_TAKEN: 'Ce nom de dresseur est déjà pris.',
  NO_REGION_CONFIGURED: 'Le jeu n’a pas encore de région jouable.',
  PUSH_DISABLED: 'Les notifications ne sont pas disponibles pour le moment.',
  PUSH_ENDPOINT_REFUSED:
    'Ce navigateur utilise un service de notifications que le jeu ne prend pas en charge.',
  ZONE_MISSING_IN_VERSION: 'Cette zone a été retirée du jeu.',
  TRAINER_MISSING_IN_VERSION: 'Ce dresseur a été retiré du jeu.',
  DUNGEON_MISSING_IN_VERSION: 'Ce donjon a été retiré du jeu.',
  QUEST_MISSING_IN_VERSION: 'Cette quête a été retirée du jeu.',
  UNAUTHENTICATED: 'Ta session a expiré : reconnecte-toi.',
  VALIDATION: 'Demande invalide, réessaie.',
  REQUEST: 'Demande refusée, réessaie.',
  NETWORK: 'Connexion au serveur perdue. Vérifie ta connexion et réessaie.',
  RATE_LIMITED: 'Trop d’actions d’un coup, réessaie dans quelques secondes.',
  GUILD_MESSAGE_RATE_LIMITED: 'Doucement ! Attends quelques secondes avant d’écrire à nouveau.',
  ALREADY_REPORTED: 'Tu as déjà signalé ceci : l’équipe du jeu va s’en occuper.',
  REPORT_LIMIT_REACHED: 'Tu as envoyé beaucoup de signalements aujourd’hui : réessaie plus tard.',
  ACCOUNT_SUSPENDED: 'Ton compte est suspendu.',
  TIMEOUT: 'Le serveur ne répond pas à temps. Vérifie si l’action est passée, puis réessaie.',
  BUSY: 'Serveur très sollicité, réessaie dans un instant.',
  CONFLICT: 'Une autre demande vient de faire la même chose : actualise et réessaie.',
  INVALID_STATE: 'Action annulée : ton argent ou ton stock ne suffit plus. Actualise et réessaie.',
  INTERNAL: 'Erreur du serveur, réessaie dans un instant.',
  HTTP_429: 'Trop d’actions d’un coup, réessaie dans quelques secondes.',
  HTTP_502: 'Serveur en cours de redémarrage, réessaie dans un instant.',
  HTTP_503: 'Serveur en cours de redémarrage, réessaie dans un instant.',
  HTTP_504: 'Serveur en cours de redémarrage, réessaie dans un instant.',
};

/** Message d'un code d'erreur ; un code inconnu du jeu (serveur plus récent) s'affiche tel quel. */
export const errorMessage = (code: string): string =>
  (GAME_ERRORS as Record<string, string>)[code] ?? code;

/** Message d'une erreur attrapée, quelle qu'elle soit. */
export const errorText = (err: unknown) =>
  err instanceof ApiError ? errorMessage(err.code) : 'Erreur inconnue';

/**
 * Refus de l'authentification (Better Auth, en anglais) traduits pour le joueur ; un code non
 * listé garde le message de Better Auth.
 */
const AUTH_ERRORS: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: 'Adresse ou mot de passe incorrect.',
  USER_ALREADY_EXISTS: 'Un compte existe déjà avec cette adresse.',
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: 'Un compte existe déjà avec cette adresse.',
  PASSWORD_TOO_SHORT: 'Mot de passe trop court (8 caractères au moins).',
  EMAIL_NOT_VERIFIED:
    'Adresse pas encore confirmée : ouvre le lien de l’e-mail qui vient de t’être renvoyé.',
  INVALID_CODE: 'Code incorrect ou expiré.',
  INVALID_BACKUP_CODE: 'Code de secours incorrect ou déjà utilisé.',
  INVALID_TWO_FACTOR_COOKIE: 'Délai dépassé : reconnecte-toi avec ton mot de passe.',
  ACCOUNT_TEMPORARILY_LOCKED: 'Trop de codes incorrects : compte bloqué 15 minutes.',
  MISSING_RESPONSE: 'Coche d’abord la vérification anti-robots.',
  VERIFICATION_FAILED: 'La vérification anti-robots a échoué : réessaie.',
};

/** Message d'un refus de Better Auth (`result.error` de `authClient`). */
export function authErrorMessage(error: { code?: string; message?: string; status?: number }) {
  if (error.status === 429) return 'Trop de tentatives : réessaie dans quelques minutes.';
  return (error.code && AUTH_ERRORS[error.code]) || error.message || 'Échec de l’authentification.';
}
