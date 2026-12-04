/**
 * Les activités du jeu où un talent peut agir.
 */

/**
 * Activités où un talent peut agir. `breeding` : parents en pension et assistant de la Pension ;
 * `incubator` : assistant de la couveuse ; `laboratory` : assistant du Laboratoire ; `center` : Pokémon
 * soigné au Centre Pokémon et assistant du Centre ; `farm` : assistant de la ferme à baies ;
 * `underground` : Pokémon envoyés creuser dans les souterrains ; `transfer` : Pokémon transféré.
 */
export type AbilityActivity =
  | 'expedition'
  | 'quest'
  | 'battle'
  | 'dungeon'
  | 'breeding'
  | 'incubator'
  | 'laboratory'
  | 'center'
  | 'farm'
  | 'underground'
  | 'transfer';

/** Nom de chaque activité, tel que l'admin et le wiki l'affichent. */
export const ABILITY_ACTIVITY_LABELS: Record<AbilityActivity, string> = {
  expedition: 'expéditions',
  quest: 'légendaires',
  battle: 'combats de dresseurs',
  dungeon: 'donjons',
  breeding: 'pension (parents et assistant)',
  incubator: 'couveuse (assistant)',
  laboratory: 'Laboratoire (assistant)',
  center: 'Centre Pokémon (soigné et assistant)',
  farm: 'ferme à baies (assistant)',
  underground: 'souterrains',
  transfer: 'transfert',
};
