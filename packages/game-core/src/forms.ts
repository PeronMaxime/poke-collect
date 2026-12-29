import { defaultFormName, getForm, getSpecies, speciesForms } from '@poke/data';
import type { FormKind } from '@poke/data';
import type { Gender } from './pokemon';

/**
 * Formes (PokéAPI `varieties` et formes d'apparence) : elles se transmettent le long d'une lignée
 * par leur suffixe (Rattata d'Alola → Rattatac d'Alola, Lépidonille Toundra → Prismillon Toundra,
 * Goupix d'Alola en œuf).
 */

/**
 * Formes qui n'évoluent qu'en une forme de même suffixe : une forme régionale garde sa région, et
 * une Méga-Évolution, un Gigamax ou une forme de combat n'évolue pas (Pikachu Gigamax).
 */
const STRICT_KINDS: ReadonlySet<FormKind> = new Set([
  'regional',
  'mega',
  'primal',
  'gmax',
  'battle',
]);

/**
 * Formes événementielles (Pikachu Partenaire, à casquette ou Cosplay, Évoli Partenaire, Pichu
 * Troizépi) : comme dans la série, elles n'évoluent pas et un œuf donne la forme par défaut.
 */
const EVENT_FORM_NAME =
  /^(pikachu-(.+-cap|rock-star|belle|pop-star|phd|libre|cosplay|starter)|eevee-starter|pichu-spiky-eared)$/;

/** La forme est-elle une forme événementielle (voir `EVENT_FORM_NAME`) ? */
export function isEventForm(formId: number | null | undefined): boolean {
  const form = formId != null ? getForm(formId) : undefined;
  return !!form && EVENT_FORM_NAME.test(form.name);
}

/**
 * Région d'une forme régionale, lue au début de son suffixe (`alola`, `galar-standard` → `galar`,
 * `paldea-combat-breed` → `paldea`) ; null pour toute autre forme ou la forme par défaut.
 */
export function regionalFormRegionId(formId: number | null | undefined): string | null {
  const form = formId != null ? getForm(formId) : undefined;
  return form?.kind === 'regional' ? (form.formName.split('-')[0] ?? null) : null;
}

/**
 * Forme femelle d'une espèce dont l'apparence suit le sexe (`<espèce>-female` : Viskuse, Moyade,
 * Némélios, Mistigrix…), ou undefined si l'espèce n'en a pas. Les Méga-Évolutions n'en sont pas.
 */
export function femaleFormId(speciesId: number): number | undefined {
  const species = getSpecies(speciesId);
  if (!species) return undefined;
  return speciesForms(speciesId).find((f) => f.name === `${species.name}-female`)?.id;
}

/** La forme est-elle la forme femelle d'une espèce dont l'apparence suit le sexe ? */
export function isFemaleForm(formId: number | null | undefined): boolean {
  const form = formId != null ? getForm(formId) : undefined;
  return !!form && femaleFormId(form.speciesId) === form.id;
}

/**
 * Forme d'un Pokémon de ce sexe chez une espèce dont l'apparence suit le sexe : la forme femelle
 * pour une femelle, la forme par défaut (null) sinon ; undefined si l'espèce n'en dépend pas.
 */
export function genderFormId(speciesId: number, gender: Gender): number | null | undefined {
  const female = femaleFormId(speciesId);
  if (female === undefined) return undefined;
  return gender === 'female' ? female : null;
}

/**
 * Forme de même suffixe chez une autre espèce de la lignée, ou null (forme par défaut). La forme
 * par défaut a aussi son suffixe quand elle change le long de la lignée : un Lépidonille sans
 * forme (motif Blizzard) devient un Prismillon Blizzard, et non le Prismillon Floraison par défaut.
 */
export function counterpartFormId(
  fromSpeciesId: number,
  formId: number | null | undefined,
  toSpeciesId: number,
): number | null {
  const form = formId != null ? getForm(formId) : undefined;
  const suffix = form ? form.formName : defaultFormName(fromSpeciesId);
  if (suffix === undefined) return null;
  return speciesForms(toSpeciesId).find((f) => f.formName === suffix)?.id ?? null;
}

/**
 * Évolution permise par la seule correspondance des suffixes : Miaouss de Galar n'évolue pas en
 * Persian (il évolue en Berserkatt, par une condition PokéAPI propre à sa forme).
 */
export function canEvolveInForm(formId: number | null | undefined, toSpeciesId: number): boolean {
  const form = formId != null ? getForm(formId) : undefined;
  if (!form || !STRICT_KINDS.has(form.kind)) return true;
  return counterpartFormId(form.speciesId, formId, toSpeciesId) !== null;
}

/**
 * Forme d'une espèce désignée par son nom PokéAPI `pokemon-form` (conditions d'évolution) :
 * identifiant de la forme, null pour la forme par défaut (`toxtricity-amped`), undefined si le nom
 * appartient à une autre espèce.
 */
export function formIdByName(speciesId: number, name: string): number | null | undefined {
  const form = speciesForms(speciesId).find((f) => f.name === name);
  if (form) return form.id;
  const species = getSpecies(speciesId);
  return species && (name === species.name || name.startsWith(`${species.name}-`))
    ? null
    : undefined;
}
