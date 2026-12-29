import {
  defaultFormName,
  femaleMegaForm,
  forms as allForms,
  getForm,
  getFormByName,
  getSpecies,
} from '@poke/data';
import { BATTLE_FORM_RULES } from '../battle-forms';
import type { IntegrityCheck } from './context';
import { obtainableItemIds } from './item-uses';

/** Lignée d'une espèce (chaîne d'évolution PokéAPI), ou null si l'espèce est inconnue. */
const chainOf = (speciesId: number) => getSpecies(speciesId)?.evolutionChainId ?? null;

/**
 * Formes de combat : prises en combat par un Pokémon de leur forme de départ obtenable (Mode
 * Transe : le talent caché s'obtient avec un Patch Talent).
 */
function giveBattleForms(
  chains: ReadonlySet<number>,
  hasForm: (formId: number) => boolean,
  give: (speciesId: number, formId: number) => void,
): void {
  for (const [from, rule] of Object.entries(BATTLE_FORM_RULES)) {
    const fromForm = getFormByName(from);
    const species = fromForm ? undefined : getSpecies(from);
    const reached = fromForm
      ? hasForm(fromForm.id)
      : !!species && chains.has(chainOf(species.id) ?? -1);
    if (!reached) continue;
    for (const { name } of rule.forms) {
      const form = getFormByName(name);
      if (form) give(form.speciesId, form.id);
    }
  }
}

/**
 * Ce que le jeu permet d'obtenir : les lignées dont un Pokémon s'obtient (rencontres et rencontres
 * spéciales des zones en jeu, starters, Pokémon offerts par les quêtes en jeu, fossiles, lots du
 * casino), et les
 * formes obtenues, par identifiant et par « lignée + suffixe » (une forme se transmet le long de sa
 * lignée, en évoluant comme en œuf : Lépidonille Toundra → Prismillon Toundra), y compris celles
 * que donne un objet tenu obtenable (Méga-Gemme, objet de forme, Plaque d'un Pokémon à
 * Multi-Type), et les formes de combat d'une forme de départ obtenable. Approximation : une évolution ajoutée dans l'admin d'une lignée à une autre relie
 * les deux.
 */
function obtainable(check: IntegrityCheck) {
  const { content, activeZoneIds, isActive, disabled } = check;
  const chains = new Set<number>();
  const forms = new Set<number>();
  const suffixes = new Set<string>();
  const give = (speciesId: number, formId?: number | null) => {
    const chain = chainOf(speciesId);
    if (chain === null) return;
    chains.add(chain);
    const form = formId != null ? getForm(formId) : undefined;
    if (!form) {
      // Lépidonille par défaut a un motif, qu'il garde en évoluant (Prismillon Blizzard).
      const suffix = defaultFormName(speciesId);
      if (suffix) suffixes.add(`${chain}:${suffix}`);
      return;
    }
    forms.add(form.id);
    suffixes.add(`${chain}:${form.formName}`);
  };
  for (const zone of content.zones) {
    if (!activeZoneIds.has(zone.id)) continue;
    for (const e of zone.encounters) if (!disabled.has(e.speciesId)) give(e.speciesId, e.formId);
    for (const e of zone.specialEncounters) give(e.speciesId, e.formId);
  }
  for (const region of content.regions) {
    if (isActive('region', region.id)) for (const id of region.starterSpeciesIds) give(id);
  }
  for (const quest of content.quests) {
    if (isActive('quest', quest.id))
      for (const p of quest.rewards.pokemon) give(p.speciesId, p.formId);
  }
  for (const item of content.items) {
    for (const e of item.effects) if (e.type === 'fossil') give(e.speciesId, e.formId);
  }
  for (const prize of content.balance.casino.prizes) {
    if (prize.reward.type === 'pokemon') give(prize.reward.speciesId);
  }
  // Évolutions ajoutées dans l'admin : elles relient deux lignées (dans un seul sens).
  for (let changed = true; changed;) {
    changed = false;
    for (const o of content.evolutionOverrides) {
      const from = chainOf(o.fromSpeciesId);
      const to = chainOf(o.toSpeciesId);
      if (!o.enabled || from === null || to === null || !chains.has(from) || chains.has(to))
        continue;
      chains.add(to);
      changed = true;
    }
  }
  // Formes tenues : l'objet s'obtient (butin, récompense, boutique, donjon) et l'espèce aussi.
  const items = obtainableItemIds(content);
  // Multi-Type : une Plaque donne la forme de son type (Arceus Feu) aux espèces obtenables dont un
  // talent a la brique `heldItemType`.
  const typeAbilities = new Set(
    content.abilities
      .filter((a) => a.effects.some((e) => e.type === 'heldItemType'))
      .map((a) => a.id),
  );
  const typeForms = allForms.filter(
    (f) =>
      f.types.length === 1 &&
      chains.has(chainOf(f.speciesId) ?? -1) &&
      !!getSpecies(f.speciesId)?.abilities.some((a) => typeAbilities.has(a.name)),
  );
  for (const item of content.items) {
    if (!items.has(item.id)) continue;
    for (const e of item.effects) {
      const form = e.type === 'megaEvolution' || e.type === 'formChange' ? getForm(e.formId) : null;
      if (form && chains.has(chainOf(form.speciesId) ?? -1)) {
        give(form.speciesId, form.id);
        // Même gemme pour la forme Méga de la femelle (Mistigrix).
        give(form.speciesId, femaleMegaForm(form)?.id);
      }
      if (e.type !== 'typeChange') continue;
      for (const f of typeForms) if (f.types[0] === e.pokemonType) give(f.speciesId, f.id);
    }
  }
  const hasForm = (formId: number) => {
    const form = getForm(formId);
    if (!form) return false;
    const chain = chainOf(form.speciesId);
    // Une femelle prend d'elle-même la forme de son sexe (Némélios, Mistigrix).
    const female = form.name === `${getSpecies(form.speciesId)?.name}-female`;
    return (
      forms.has(formId) ||
      suffixes.has(`${chain}:${form.formName}`) ||
      (female && chains.has(chain ?? -1))
    );
  };
  giveBattleForms(chains, hasForm, give);
  return {
    species: (speciesId: number) => chains.has(chainOf(speciesId) ?? -1),
    form: hasForm,
  };
}

/**
 * Collections : espèces, formes et région connues, Pokémon obtenables, récompense valide.
 */
export function checkCollections(check: IntegrityCheck): void {
  const { content, add, checkReward, regionIds } = check;
  const can = obtainable(check);
  for (const c of content.collections) {
    // Une collection d'une région à venir n'est pas encore visible.
    const visible = !c.regionId || check.isActive('region', c.regionId);
    const unknown = c.speciesIds.filter((id) => !getSpecies(id));
    if (unknown.length > 0) {
      add('error', 'collection', c.id, `Espèces inconnues : ${unknown.join(', ')}`);
    }
    if (new Set(c.speciesIds).size !== c.speciesIds.length) {
      add('warning', 'collection', c.id, 'Espèce en double dans la liste');
    }
    const unknownForms = c.formIds.filter((id) => !getForm(id));
    if (unknownForms.length > 0) {
      add('error', 'collection', c.id, `Formes inconnues : ${unknownForms.join(', ')}`);
    }
    if (new Set(c.formIds).size !== c.formIds.length) {
      add('warning', 'collection', c.id, 'Forme en double dans la liste');
    }
    if (c.regionId && !regionIds.has(c.regionId)) {
      add('error', 'collection', c.id, `Région « ${c.regionId} » inconnue`);
    }
    const missing = [
      ...c.speciesIds
        .filter((id) => getSpecies(id) && !can.species(id))
        .map((id) => getSpecies(id)!.nameFr),
      ...c.formIds.filter((id) => getForm(id) && !can.form(id)).map((id) => getForm(id)!.nameFr),
    ];
    if (visible && missing.length > 0) {
      add(
        'warning',
        'collection',
        c.id,
        `Introuvable en jeu (ni rencontre, ni starter, ni quête, ni fossile, ni casino pour sa lignée, ni objet tenu, ni forme de combat) : ${missing.join(', ')}`,
      );
    }
    checkReward('collection', c.id, c.rewards);
  }
}
