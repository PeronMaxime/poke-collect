import type { Weather } from './schemas';

/**
 * Formes de combat : les Pokémon qui changent de forme pendant un combat, et à quelle condition.
 * Ce sont des règles de la série, pas des réglages : la table n'est pas éditable dans l'admin. Le
 * déroulement est dans `game-core/dungeon/forms.ts` ; elle est ici pour que le contrôle de
 * cohérence des collections sache que ces formes s'obtiennent.
 */

/**
 * Ce qui fait changer de forme : la météo du combat, la moitié des PV, chaque attaque lancée, ou
 * la posture (`stance` : prise après une attaque reçue, quittée après une attaque lancée).
 */
export type BattleFormTrigger = 'weather' | 'halfHp' | 'attack' | 'stance';

/** Règle de changement de forme d'une forme de départ. */
export interface BattleFormRule {
  trigger: BattleFormTrigger;
  /** Talent nécessaire (nom PokéAPI) ; absent = aucun. */
  ability?: string;
  /** Chance de changer de forme après chaque attaque (déclencheur `attack`). */
  chance?: number;
  /** Formes prises (nom PokéAPI), avec la météo qui appelle chacune (déclencheur `weather`). */
  forms: readonly { name: string; weather?: Weather }[];
}

/**
 * Règles par forme de départ (nom PokéAPI de l'espèce pour sa forme par défaut, sinon de la
 * forme) : Morphéo et Ceriflor selon la météo, Darumacho (normal et de Galar) en Mode Transe à la
 * moitié de ses PV, Meloetta une fois sur 4 à chacune de ses attaques, Exagide avec Déclic
 * Tactique (Assaut après une attaque reçue, Parade après une attaque lancée).
 */
export const BATTLE_FORM_RULES: Readonly<Record<string, BattleFormRule>> = {
  castform: {
    trigger: 'weather',
    forms: [
      { name: 'castform-sunny', weather: 'sun' },
      { name: 'castform-rainy', weather: 'rain' },
      { name: 'castform-snowy', weather: 'hail' },
    ],
  },
  cherrim: { trigger: 'weather', forms: [{ name: 'cherrim-sunshine', weather: 'sun' }] },
  darmanitan: { trigger: 'halfHp', ability: 'zen-mode', forms: [{ name: 'darmanitan-zen' }] },
  'darmanitan-galar-standard': {
    trigger: 'halfHp',
    ability: 'zen-mode',
    forms: [{ name: 'darmanitan-galar-zen' }],
  },
  meloetta: { trigger: 'attack', chance: 0.25, forms: [{ name: 'meloetta-pirouette' }] },
  aegislash: { trigger: 'stance', ability: 'stance-change', forms: [{ name: 'aegislash-blade' }] },
};
