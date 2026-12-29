import { getForm } from '@poke/data';
import type { PokemonForm } from '@poke/data';
import {
  WEATHER_LABELS,
  baseSpeciesId,
  battleFormCondition,
  encounterProbabilities,
  formItemOptions,
  isBreedable,
  megaOptions,
} from '@poke/game-core';
import type { GameContext } from '@poke/game-core';
import { abilityLabel } from '../../lib/labels';

/**
 * Façons d'obtenir un Pokémon (ou l'une de ses formes) : zones d'expédition, rencontres spéciales,
 * quêtes, fossiles, invocations, lots du casino, objet tenu (Méga-Gemme, objet de forme), forme
 * prise en combat, évolution, œufs. Partagé par le Wiki et la fiche du Pokédex.
 */
export function pokemonSources(ctx: GameContext, speciesId: number, formId: number | null) {
  const species = ctx.species(speciesId, formId);
  const same = (p: { speciesId: number; formId?: number | null }) =>
    p.speciesId === speciesId && (p.formId ?? null) === formId;
  const zones = ctx.zones.flatMap((zone) => {
    const probability = encounterProbabilities(ctx, zone).find(same)?.probability;
    const encounters = zone.encounters.filter(same);
    if (!probability || encounters.length === 0) return [];
    const minLevel = Math.min(...encounters.map((e) => e.minLevel));
    const maxLevel = Math.max(...encounters.map((e) => e.maxLevel));
    return [{ zone, probability, minLevel, maxLevel }];
  });
  const specials = ctx.zones.flatMap((zone) =>
    zone.specialEncounters.filter(same).map((special) => ({ zone, special })),
  );
  const quests = ctx.quests.flatMap((q) =>
    q.rewards.pokemon
      .filter(same)
      .map((p) => ({ quest: q, level: p.level, roaming: p.roaming != null })),
  );
  const fossils = ctx.content.items.filter((i) => {
    const effect = ctx.itemEffect(i.id, 'fossil');
    return !!effect && same(effect);
  });
  // Objets d'invocation (Clé de Voûte → Spiritomb), utilisés depuis le sac.
  const summons = ctx.content.items.filter((i) => {
    const effect = ctx.itemEffect(i.id, 'summon');
    return !!effect && same(effect);
  });
  // Lots Pokémon du casino (forme de base seulement), qu’on n’obtient que là.
  const casino =
    formId === null
      ? ctx.balance.casino.prizes.filter(
          (p) => p.reward.type === 'pokemon' && p.reward.speciesId === speciesId,
        )
      : [];
  const form = formId !== null ? getForm(formId) : undefined;
  // Forme prise en tenant un objet : Méga-Gemme ou objet de forme (Orbe Bleu, Météorites…).
  const heldOf =
    form && form.kind !== 'regional'
      ? [...megaOptions(ctx, speciesId), ...formItemOptions(ctx, speciesId)].find(
          (o) => o.form.id === formId,
        )
      : undefined;
  // Forme prise en combat (Morphéo, Ceriflor, Darumacho, Meloetta, Exagide).
  const battleForm = formId !== null ? battleFormCondition(formId) : undefined;
  // Les œufs contiennent la première espèce de la lignée (forme régionale comprise).
  const fromEgg =
    !!species &&
    isBreedable(species) &&
    baseSpeciesId(ctx, speciesId) === speciesId &&
    (form === undefined || form.kind === 'regional');
  // Une Méga-Évolution ou une forme de combat ne s'obtient pas par évolution.
  const parent =
    species?.evolvesFromSpeciesId != null && (form === undefined || form.kind === 'regional')
      ? ctx.species(species.evolvesFromSpeciesId)
      : undefined;
  return { zones, specials, quests, fossils, summons, casino, heldOf, battleForm, parent, fromEgg };
}

/** Condition d'une forme de combat, à la suite de « prend cette forme en ». */
function battleFormWhen(condition: NonNullable<ReturnType<typeof battleFormCondition>>): string {
  const ability = abilityLabel(condition.ability ?? '');
  switch (condition.trigger) {
    case 'weather':
      return `combat sous la météo « ${WEATHER_LABELS[condition.weather ?? 'clear']} »`;
    case 'halfHp':
      return `combat, sous la moitié de ses PV, avec le talent ${ability}`;
    case 'stance':
      return `combat, après avoir reçu une attaque, avec le talent ${ability}`;
    case 'attack':
      return `combat : à chacune de ses attaques, une chance sur ${Math.round(1 / (condition.chance ?? 1))} de changer de forme`;
  }
}

/**
 * Comment prendre une forme de combat, en une phrase : météo, Mode Transe, Déclic Tactique, ou
 * chance à chaque attaque (Meloetta).
 * La forme prise au moins une fois par un Pokémon du joueur compte pour sa collection.
 */
export function battleFormText(
  ctx: GameContext,
  speciesId: number,
  condition: NonNullable<ReturnType<typeof battleFormCondition>>,
): string {
  const name = ctx.species(speciesId, condition.fromFormId)?.nameFr ?? '';
  return `${name} prend cette forme en ${battleFormWhen(condition)}. Une fois prise par l’un de tes Pokémon, elle compte pour la collection.`;
}

/** Niveaux d'une rencontre : « N.12 » ou « N.10–12 ». */
export function levelRange(minLevel: number, maxLevel: number): string {
  return minLevel === maxLevel ? `N.${minLevel}` : `N.${minLevel}–${maxLevel}`;
}

/** Nom de la façon de prendre une forme tenue : Méga-Évolution, Primo-Résurgence ou changement de forme. */
export function heldFormLabel(form: Pick<PokemonForm, 'kind'>): string {
  if (form.kind === 'mega') return 'Méga-Évolution';
  return form.kind === 'primal' ? 'Primo-Résurgence' : 'Changement de forme';
}
