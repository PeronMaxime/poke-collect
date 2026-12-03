/**
 * Page « Objets » : catalogue des objets (nom, catégorie, rareté, prix) et leurs effets, un
 * formulaire par type d'effet.
 */
import {
  CHEST_RARITIES,
  CHEST_RARITY_LABELS,
  HELD_BONUS_KINDS,
  ITEM_CATEGORIES,
  RARITIES,
  itemSchema,
  lowestUnitPrice,
  suggestedSellPrice,
} from '@poke/content';
import { DEFAULT_LEGENDARY_BATTLE } from '@poke/content';
import type { HeldBonusKind, Item, ItemCategory, ItemEffect, Rarity } from '@poke/content';
import { forms, items as pokeApiItems, natures, pokemonTypes, typeWeaknesses } from '@poke/data';
import type { GameContext } from '@poke/game-core';
import { EntityPage } from '../../components/EntityPage';
import type { EntityFormProps } from '../../components/EntityPage';
import {
  Field,
  NullableNumberInput,
  NullableTextInput,
  NumberInput,
  Section,
  SelectInput,
  TextInput,
  Toggle,
} from '../../components/forms/fields';
import { FormSelect, ItemIcon, SpeciesSelect, TypeSelect } from '../../components/forms/pickers';
import type { FieldErrors } from '../../components/forms/fields';
import type { WorkingVersion } from '../../lib/content';
import { LegendaryBattleEditor } from './QuestPokemonEditor';

const CATEGORY_LABELS: Record<ItemCategory, string> = {
  ball: 'Ball',
  heal: 'Soin',
  berry: 'Baie',
  evolution: 'Évolution',
  training: 'Entraînement',
  breeding: 'Élevage',
  endgame: 'Endgame',
  fossil: 'Fossile',
  megaStone: 'Méga-Gemme',
  formItem: 'Objet de forme',
  heldItem: 'Objet tenu',
  chest: 'Coffre',
  quest: 'Objet de quête',
  artifact: 'Artefact',
  misc: 'Divers',
};

/** Libellé de chaque rareté d'objet. */
export const RARITY_LABELS: Record<Rarity, string> = {
  common: 'Commun',
  uncommon: 'Peu commun',
  rare: 'Rare',
  epic: 'Épique',
  legendary: 'Légendaire',
};

/** Formes Méga, par numéro d'espèce (effet Méga-Évolution). */
const MEGA_FORMS = forms
  .filter((f) => f.kind === 'mega')
  .sort((a, b) => a.speciesId - b.speciesId || a.id - b.id);

/**
 * Formes d'un objet de forme, par numéro d'espèce : toutes sauf Méga (Méga-Gemme) et régionales
 * (pas une forme tenue) ; Primo-Résurgences d'abord, la forme la plus courante de ces objets.
 */
const HELD_FORMS = forms
  .filter((f) => f.kind !== 'mega' && f.kind !== 'regional')
  .sort(
    (a, b) =>
      Number(b.kind === 'primal') - Number(a.kind === 'primal') ||
      a.speciesId - b.speciesId ||
      a.id - b.id,
  );

/** Types d'effets disponibles : en ajouter un nouveau demande du code (game-core). */
const EFFECTS: Record<
  ItemEffect['type'],
  { label: string; help: string; create: () => ItemEffect }
> = {
  ball: {
    label: 'Ball',
    help: 'Utilisable pour capturer ; multiplie la probabilité de capture, ou capture à coup sûr (Master Ball).',
    create: () => ({ type: 'ball', catchMultiplier: 1 }),
  },
  captureBoost: {
    label: 'Bonus de capture',
    help: 'Consommé à chaque tentative ; multiplie la probabilité de capture.',
    create: () => ({ type: 'captureBoost', multiplier: 1.5 }),
  },
  breedingIvs: {
    label: 'Héritage d’IV',
    help: 'Tenu par un parent en pension : nombre d’IV transmis à l’œuf (Nœud Destin : 5).',
    create: () => ({ type: 'breedingIvs', count: 5 }),
  },
  breedingNature: {
    label: 'Transmission de nature',
    help: 'Tenu par un parent en pension : chance de transmettre sa nature (Pierre Stase).',
    create: () => ({ type: 'breedingNature', chance: 1 }),
  },
  shinyCharm: {
    label: 'Charme Chroma',
    help: 'Possédé dans le sac (non consommé) : multiplie le taux chromatique des rencontres et des éclosions. Non cumulable : le meilleur s’applique.',
    create: () => ({ type: 'shinyCharm', multiplier: 3 }),
  },
  ivCap: {
    label: 'Capsule (IV)',
    help: 'Utilisée sur un Pokémon : un IV au choix passe à 31 (Capsule d’Argent), ou les 6 (Capsule d’Or). Consommée.',
    create: () => ({ type: 'ivCap', all: false }),
  },
  mint: {
    label: 'Aromate (nature)',
    help: 'Utilisé sur un Pokémon : change sa nature effective (stats), la nature d’origine reste affichée. Consommé.',
    create: () => ({ type: 'mint', nature: 'adamant' }),
  },
  abilityChange: {
    label: 'Changement de talent',
    help: 'Utilisé sur un Pokémon (qui arrive sans talent) : donne un talent normal au hasard, puis l’autre (Pilule Talent), ou le talent caché (Patch Talent). Consommé.',
    create: () => ({ type: 'abilityChange', hidden: false }),
  },
  fossil: {
    label: 'Fossile',
    help: 'Déposé au Laboratoire (consommé) : devient le Pokémon choisi, au niveau donné, après la durée de restauration.',
    create: () => ({ type: 'fossil', speciesId: 138, formId: null, level: 10, minutes: 120 }),
  },
  megaEvolution: {
    label: 'Méga-Évolution',
    help: 'Méga-Gemme : au PC, un Pokémon de l’espèce (forme normale) la tient et passe dans la forme Méga choisie. Retirée du sac, rendue quand il redevient normal.',
    create: () => ({ type: 'megaEvolution', formId: MEGA_FORMS[0]!.id }),
  },
  formChange: {
    label: 'Changement de forme',
    help: 'Objet de forme (Orbe Bleu, Météorite…) : comme une Méga-Gemme, un Pokémon de l’espèce (forme normale) le tient au PC et passe dans la forme choisie. Retiré du sac, rendu quand il reprend sa forme normale. Une Primo-Résurgence prend le talent de sa forme et ne compte pas dans la limite d’une Méga par équipe.',
    create: () => ({ type: 'formChange', formId: HELD_FORMS[0]!.id }),
  },
  revive: {
    label: 'Rappel',
    help: 'Utilisé sur un Pokémon K.O. (depuis le sac ou sa fiche au PC) : il est aussitôt soigné, sans passer par le Centre Pokémon. Consommé.',
    create: () => ({ type: 'revive' }),
  },
  berryPlant: {
    label: 'Plantation (ferme)',
    help: 'Plantée à la ferme à baies (consommée) : pousse pendant la durée donnée tant qu’un assistant Eau arrose le champ, puis donne entre le minimum et le maximum de baies de la même espèce.',
    create: () => ({ type: 'berryPlant', minutes: 60, minYield: 1, maxYield: 3 }),
  },
  battleHeal: {
    label: 'Soin en combat',
    help: 'En combat (donjon, dresseur) : un bouton permet de la donner au Pokémon actif, qui récupère cette part de ses PV max (Baie Sitrus), au plus une fois par durée de recharge. Consommée.',
    create: () => ({ type: 'battleHeal', fraction: 0.25, cooldownSeconds: 10 }),
  },
  happiness: {
    label: 'Bonheur',
    help: 'Utilisée sur un Pokémon (depuis le sac ou sa fiche au PC) : son bonheur augmente (Baie Grena). Consommée.',
    create: () => ({ type: 'happiness', amount: 1 }),
  },
  levelUp: {
    label: 'Niveaux',
    help: 'Utilisé sur un Pokémon (depuis le sac ou sa fiche au PC) : il gagne ce nombre de niveaux, sans dépasser 100 (Super Bonbon). Consommé.',
    create: () => ({ type: 'levelUp', levels: 1 }),
  },
  encounterBoost: {
    label: 'Rencontres en expédition',
    help: 'Emportée en expédition : multiplie le rythme des rencontres pendant le temps d’effet d’une baie (Équilibrage), pour chaque baie entamée (Baie Nanana). Les baies pas encore entamées sont rendues.',
    create: () => ({ type: 'encounterBoost', multiplier: 2 }),
  },
  guildChest: {
    label: 'Coffre de guilde',
    help: 'Gagné en terminant une quête de guilde : ouvert depuis le sac, il donne des lots tirés parmi ceux de sa rareté (page Guildes). Le premier objet de chaque rareté sert de récompense.',
    create: () => ({ type: 'guildChest', rarity: 'bronze' }),
  },
  farmPlot: {
    label: 'Parcelle de ferme',
    help: 'Achetée en boutique : débloque aussitôt une parcelle de la ferme par objet, sans passer par le sac. Le prix de l’article (premier achat) est multiplié par ce facteur à chaque achat, arrondi à 3 chiffres ; un seul lot par achat.',
    create: () => ({ type: 'farmPlot', priceGrowth: 1.4 }),
  },
  heldBonus: {
    label: 'Objet tenu à bonus',
    help: 'Donné à un Pokémon depuis sa fiche au PC (un par Pokémon, en plus d’une Méga-Gemme). Le bonus indiqué est celui du niveau maximal ; chaque niveau en donne une part égale (niveaux et coûts d’amélioration : Équilibrage → Objets tenus). Critique : points ajoutés au taux ; bonheur : +200 % = gains × 3. Pièce Rune : la meilleure de l’équipe compte, sans cumul. Soin régulier (Restes) : part des PV max rendue au porteur au combat à chaque intervalle (6,25 % = 1/16).',
    create: () => ({ type: 'heldBonus', bonus: 'typeDamage', attackType: 'fire', percent: 20 }),
  },
  typeChange: {
    label: 'Changement de type',
    help: 'Plaque : objet tenu à bonus (ajouter aussi l’effet « Objet tenu à bonus ») que seules les espèces dont un talent change de type avec l’objet tenu peuvent tenir (Arceus, Multi-Type) ; les autres Pokémon ne la voient pas sur leur fiche. Avec son talent, le porteur prend ce type et passe dans la forme de son espèce de ce type (Arceus Feu), attaque comprise.',
    create: () => ({ type: 'typeChange', pokemonType: 'fire' }),
  },
  summon: {
    label: 'Invocation',
    help: 'Utilisé depuis le sac (consommé au lancement) : le Pokémon choisi apparaît pour un combat réglé comme un combat légendaire, sans délai ni Pokédex régional imposé à l’équipe. Vaincu, il se capture d’une seule Ball à la chance indiquée (Master Ball : toujours) ; capturé, il garde son niveau en combat, avec au moins le nombre d’IV parfaits indiqué. Pas de nouvelle invocation du même objet tant qu’un Pokémon vaincu attend la Ball.',
    create: () => ({
      type: 'summon',
      speciesId: 442,
      formId: null,
      level: 60,
      perfectIvs: 3,
      battle: { ...DEFAULT_LEGENDARY_BATTLE, requiredTypes: [] },
    }),
  },
};

/** Libellé de chaque bonus d'objet tenu, dans l'admin. */
const HELD_BONUS_LABELS: Record<HeldBonusKind, string> = {
  typeDamage: 'Dégâts d’un type d’attaque',
  physicalDamage: 'Dégâts des attaques physiques',
  specialDamage: 'Dégâts des attaques spéciales',
  superEffectiveDamage: 'Dégâts des attaques super efficaces',
  speed: 'Vitesse en combat',
  critChance: 'Chance de critique (points)',
  xp: 'XP gagnée',
  money: 'Argent des combats (équipe)',
  happiness: 'Gains de bonheur',
  hpRegen: 'Soin régulier en combat (% des PV max)',
};

const pokeApiById = new Map(pokeApiItems.map((i) => [i.name, i]));

/** Page « Objets » (voir l'en-tête du fichier). */
export function ItemsPage() {
  return (
    <EntityPage<Item>
      title="Objets"
      description="Catalogue : objets PokéAPI et objets maison, rareté, catégorie et effets."
      collection="items"
      entityKind="item"
      schema={itemSchema}
      list={(w) => w.content.items}
      getKey={(i) => i.id}
      searchText={(i) => `${i.id} ${i.name} ${CATEGORY_LABELS[i.category]}`}
      renderListItem={(i, w) => (
        <span className="flex items-center gap-2">
          <ItemIcon ctx={w.ctx} id={i.id} />
          <span className="min-w-0">
            <span className="block truncate font-medium">{i.name}</span>
            <span className="block text-xs text-slate-500">
              {CATEGORY_LABELS[i.category]} · {RARITY_LABELS[i.rarity]}
            </span>
          </span>
        </span>
      )}
      create={() => ({
        id: '',
        name: '',
        description: '',
        icon: null,
        category: 'misc',
        rarity: 'common',
        sellPrice: null,
        effects: [],
        museum: true,
      })}
      duplicate={(i) => ({ ...structuredClone(i), id: `${i.id}-copie`, name: `${i.name} (copie)` })}
      renderForm={(p) => <ItemForm {...p} />}
      newLabel="Nouvel objet"
    />
  );
}

function ItemForm({
  value: item,
  onChange,
  errors,
  isNew,
  editable,
  working,
}: EntityFormProps<Item>) {
  const set = <K extends keyof Item>(key: K, v: Item[K]) => onChange({ ...item, [key]: v });
  const disabled = !editable;
  const pokeApi = pokeApiById.get(item.id);
  const used = new Set(working.content.items.map((i) => i.id));
  const unitPrice = lowestUnitPrice(working.content.shopEntries, item.id);
  const suggested = suggestedSellPrice(item, working.content.shopEntries);

  return (
    <div className="space-y-6">
      {isNew && <PokeApiStart item={item} onChange={onChange} used={used} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Identifiant"
          hint={
            pokeApi
              ? 'Objet PokéAPI : le sprite officiel est utilisé.'
              : 'Objet maison : prévoir une icône.'
          }
          error={errors.get('id')}
        >
          <TextInput value={item.id} onChange={(v) => set('id', v)} disabled={disabled || !isNew} />
        </Field>
        <Field label="Nom" error={errors.get('name')}>
          <TextInput value={item.name} onChange={(v) => set('name', v)} disabled={disabled} />
        </Field>
        <Field label="Catégorie">
          <SelectInput
            value={item.category}
            onChange={(v) => set('category', v)}
            disabled={disabled}
            options={ITEM_CATEGORIES.map((c) => ({ value: c, label: CATEGORY_LABELS[c] }))}
          />
        </Field>
        <Field label="Rareté">
          <SelectInput
            value={item.rarity}
            onChange={(v) => set('rarity', v)}
            disabled={disabled}
            options={RARITIES.map((r) => ({ value: r, label: RARITY_LABELS[r] }))}
          />
        </Field>
        <Field
          label="Prix de revente (unité)"
          hint={
            <>
              Vide = invendable.{' '}
              {unitPrice !== null && `En boutique : ${Math.floor(unitPrice)} ₽ l’unité. `}
              {suggested !== null && suggested !== item.sellPrice && (
                <button
                  type="button"
                  className="underline"
                  disabled={disabled}
                  onClick={() => set('sellPrice', suggested)}
                >
                  Suggéré : {suggested} ₽
                </button>
              )}
            </>
          }
          error={errors.get('sellPrice')}
        >
          <NullableNumberInput
            value={item.sellPrice}
            onChange={(v) => set('sellPrice', v)}
            min={0}
            unit="₽"
            placeholder="Invendable"
            disabled={disabled}
          />
        </Field>
        <Field label="Icône personnalisée (URL)" error={errors.get('icon')}>
          <div className="flex items-center gap-2">
            {item.id && <ItemIcon ctx={working.ctx} id={item.id} size={32} />}
            <NullableTextInput
              value={item.icon}
              onChange={(v) => set('icon', v)}
              disabled={disabled}
              placeholder="Sprite PokéAPI par défaut"
            />
          </div>
        </Field>
        <Field
          label="Musée"
          hint="Décoché : l’objet n’a pas de case au Musée (objet qui n’agit que dans le sac, comme le Charme Chroma)."
        >
          <Toggle
            checked={item.museum}
            onChange={(v) => set('museum', v)}
            disabled={disabled}
            label="Exposable au Musée"
          />
        </Field>
        <Field label="Description" className="sm:col-span-2" error={errors.get('description')}>
          <TextInput
            multiline
            value={item.description}
            onChange={(v) => set('description', v)}
            disabled={disabled}
            maxLength={500}
          />
        </Field>
      </div>

      <Section title="Effets">
        {item.effects.length === 0 && (
          <p className="text-sm text-slate-500">
            Aucun effet (objet de collection, ou utilisé plus tard).
          </p>
        )}
        {item.effects.map((effect, i) => (
          <EffectCard
            key={i}
            item={item}
            effect={effect}
            i={i}
            set={set}
            errors={errors}
            disabled={disabled}
            editable={editable}
            working={working}
          />
        ))}
        {editable && (
          <div className="flex flex-wrap gap-2">
            {Object.entries(EFFECTS).map(([type, def]) => (
              <button
                key={type}
                type="button"
                className="btn-ghost py-1 text-xs"
                onClick={() => set('effects', [...item.effects, def.create()])}
              >
                + {def.label}
              </button>
            ))}
          </div>
        )}
      </Section>
    </div>
  );
}

/** Nouvel objet : partir d'un objet PokéAPI pré-remplit l'identifiant, le nom et la description. */
function PokeApiStart({
  item,
  onChange,
  used,
}: {
  item: Item;
  onChange: (value: Item) => void;
  used: ReadonlySet<string>;
}) {
  return (
    <Field
      label="Partir d’un objet PokéAPI"
      hint="Pré-remplit l’identifiant, le nom, la description et le sprite."
    >
      <select
        className="input"
        value=""
        onChange={(e) => {
          const src = pokeApiById.get(e.target.value);
          if (src)
            onChange({
              ...item,
              id: src.name,
              name: src.nameFr,
              description: src.descriptionFr ?? '',
            });
        }}
      >
        <option value="">Objet maison (aucun)</option>
        {pokeApiItems
          .filter((i) => !used.has(i.name))
          .map((i) => (
            <option key={i.name} value={i.name}>
              {i.nameFr} ({i.name})
            </option>
          ))}
      </select>
    </Field>
  );
}

/** Carte d'un effet de l'objet : son nom, ses champs, et le bouton qui le retire. */
function EffectCard({
  item,
  effect,
  i,
  set,
  errors,
  disabled,
  editable,
  working,
}: {
  item: Item;
  effect: ItemEffect;
  i: number;
  set: <K extends keyof Item>(key: K, v: Item[K]) => void;
  errors: FieldErrors;
  disabled: boolean;
  editable: boolean;
  working: WorkingVersion;
}) {
  const update = (e: ItemEffect) =>
    set(
      'effects',
      item.effects.map((x, j) => (j === i ? e : x)),
    );
  return (
    <div
      key={i}
      className="flex flex-wrap items-end gap-3 rounded-lg border border-slate-200 p-3 dark:border-slate-800"
    >
      <div className="min-w-48 flex-1">
        <p className="text-sm font-medium">{EFFECTS[effect.type].label}</p>
        <p className="text-xs text-slate-500">{EFFECTS[effect.type].help}</p>
      </div>
      <BattleEffectFields
        effect={effect}
        i={i}
        errors={errors}
        update={update}
        disabled={disabled}
      />
      <BonusEffectFields
        effect={effect}
        i={i}
        errors={errors}
        update={update}
        disabled={disabled}
      />
      <PokemonEffectFields
        effect={effect}
        i={i}
        errors={errors}
        update={update}
        disabled={disabled}
        working={working}
      />
      {effect.type === 'summon' && (
        <SummonFields
          ctx={working.ctx}
          effect={effect}
          i={i}
          errors={errors}
          update={update}
          disabled={disabled}
        />
      )}
      {effect.type === 'typeChange' && (
        <Field label="Type donné" error={errors.get(`effects.${i}.pokemonType`)}>
          <TypeSelect
            value={effect.pokemonType}
            disabled={disabled}
            onChange={(pokemonType) => update({ ...effect, pokemonType })}
          />
        </Field>
      )}
      {effect.type === 'heldBonus' && (
        <HeldBonusFields
          effect={effect}
          i={i}
          errors={errors}
          update={update}
          disabled={disabled}
        />
      )}
      {editable && (
        <button
          type="button"
          className="text-slate-400 hover:text-red-600"
          onClick={() =>
            set(
              'effects',
              item.effects.filter((_, j) => j !== i),
            )
          }
        >
          ✕
        </button>
      )}
    </div>
  );
}

/** Champs des effets de Ball, de soin en combat, de Super Bonbon et de bonheur. */
function BattleEffectFields({
  effect,
  i,
  errors,
  update,
  disabled,
}: {
  effect: ItemEffect;
  i: number;
  errors: FieldErrors;
  update: (e: ItemEffect) => void;
  disabled: boolean;
}) {
  return (
    <>
      {effect.type === 'ball' && (
        <Field label="Multiplicateur" error={errors.get(`effects.${i}.catchMultiplier`)}>
          <NumberInput
            className="w-32"
            value={effect.catchMultiplier}
            min={0}
            step={0.1}
            unit="×"
            disabled={disabled}
            onChange={(v) => update({ ...effect, catchMultiplier: v })}
          />
        </Field>
      )}
      {effect.type === 'ball' && (
        <Field label="Capture">
          <SelectInput
            value={effect.guaranteed ? 'always' : 'chance'}
            disabled={disabled}
            onChange={(v) => update({ ...effect, guaranteed: v === 'always' ? true : undefined })}
            options={[
              { value: 'chance', label: 'Selon le multiplicateur' },
              { value: 'always', label: 'Assurée (100 %)' },
            ]}
          />
        </Field>
      )}
      {effect.type === 'battleHeal' && (
        <Field label="PV rendus" error={errors.get(`effects.${i}.fraction`)}>
          <NumberInput
            className="w-32"
            value={Math.round(effect.fraction * 100)}
            min={1}
            max={100}
            unit="%"
            disabled={disabled}
            onChange={(v) => update({ ...effect, fraction: v / 100 })}
          />
        </Field>
      )}
      {effect.type === 'battleHeal' && (
        <Field label="Recharge" error={errors.get(`effects.${i}.cooldownSeconds`)}>
          <NumberInput
            className="w-32"
            value={effect.cooldownSeconds}
            min={0}
            max={3600}
            unit="s"
            disabled={disabled}
            onChange={(v) => update({ ...effect, cooldownSeconds: v })}
          />
        </Field>
      )}
      {effect.type === 'levelUp' && (
        <Field label="Niveaux" error={errors.get(`effects.${i}.levels`)}>
          <NumberInput
            className="w-24"
            value={effect.levels}
            min={1}
            max={99}
            unit="+"
            disabled={disabled}
            onChange={(v) => update({ ...effect, levels: v })}
          />
        </Field>
      )}
      {effect.type === 'happiness' && (
        <Field label="Bonheur" error={errors.get(`effects.${i}.amount`)}>
          <NumberInput
            className="w-24"
            value={effect.amount}
            min={1}
            max={255}
            unit="+"
            disabled={disabled}
            onChange={(v) => update({ ...effect, amount: v })}
          />
        </Field>
      )}
    </>
  );
}

/** Champs des coffres, parcelles, bonus de rencontre et de capture, élevage, Charme Chroma et plafonds d'IV. */
function BonusEffectFields({
  effect,
  i,
  errors,
  update,
  disabled,
}: {
  effect: ItemEffect;
  i: number;
  errors: FieldErrors;
  update: (e: ItemEffect) => void;
  disabled: boolean;
}) {
  return (
    <>
      {effect.type === 'guildChest' && (
        <Field label="Rareté">
          <SelectInput
            value={effect.rarity}
            disabled={disabled}
            onChange={(rarity) => update({ ...effect, rarity })}
            options={CHEST_RARITIES.map((r) => ({
              value: r,
              label: CHEST_RARITY_LABELS[r],
            }))}
          />
        </Field>
      )}
      {effect.type === 'farmPlot' && (
        <Field label="Prix à chaque achat" error={errors.get(`effects.${i}.priceGrowth`)}>
          <NumberInput
            className="w-32"
            value={effect.priceGrowth}
            min={1}
            max={10}
            step={0.05}
            unit="×"
            disabled={disabled}
            onChange={(v) => update({ ...effect, priceGrowth: v })}
          />
        </Field>
      )}
      {effect.type === 'encounterBoost' && (
        <Field label="Rencontres" error={errors.get(`effects.${i}.multiplier`)}>
          <NumberInput
            className="w-32"
            value={effect.multiplier}
            min={1}
            max={10}
            step={0.05}
            unit="×"
            disabled={disabled}
            onChange={(v) => update({ ...effect, multiplier: v })}
          />
        </Field>
      )}
      {effect.type === 'captureBoost' && (
        <Field label="Multiplicateur" error={errors.get(`effects.${i}.multiplier`)}>
          <NumberInput
            className="w-32"
            value={effect.multiplier}
            min={0}
            step={0.1}
            unit="×"
            disabled={disabled}
            onChange={(v) => update({ ...effect, multiplier: v })}
          />
        </Field>
      )}
      {effect.type === 'breedingIvs' && (
        <Field label="IV transmis" error={errors.get(`effects.${i}.count`)}>
          <NumberInput
            className="w-32"
            value={effect.count}
            min={0}
            max={6}
            unit="IV"
            disabled={disabled}
            onChange={(v) => update({ ...effect, count: v })}
          />
        </Field>
      )}
      {effect.type === 'breedingNature' && (
        <Field label="Chance" error={errors.get(`effects.${i}.chance`)}>
          <NumberInput
            className="w-32"
            value={effect.chance}
            scale={100}
            min={0}
            max={100}
            unit="%"
            disabled={disabled}
            onChange={(v) => update({ ...effect, chance: v })}
          />
        </Field>
      )}
      {effect.type === 'shinyCharm' && (
        <Field label="Multiplicateur" error={errors.get(`effects.${i}.multiplier`)}>
          <NumberInput
            className="w-32"
            value={effect.multiplier}
            min={1}
            max={100}
            step={0.5}
            unit="×"
            disabled={disabled}
            onChange={(v) => update({ ...effect, multiplier: v })}
          />
        </Field>
      )}
      {effect.type === 'ivCap' && (
        <Field label="IV concernés">
          <SelectInput
            value={effect.all ? 'all' : 'one'}
            disabled={disabled}
            onChange={(v) => update({ ...effect, all: v === 'all' })}
            options={[
              { value: 'one', label: 'Un IV au choix' },
              { value: 'all', label: 'Les 6 IV' },
            ]}
          />
        </Field>
      )}
    </>
  );
}

/** Champs des Aromates, Pilules et Patchs, fossiles, baies à planter et Méga-Gemmes. */
function PokemonEffectFields({
  effect,
  i,
  errors,
  update,
  disabled,
  working,
}: {
  effect: ItemEffect;
  i: number;
  errors: FieldErrors;
  update: (e: ItemEffect) => void;
  disabled: boolean;
  working: WorkingVersion;
}) {
  return (
    <>
      {effect.type === 'mint' && (
        <Field label="Nature" error={errors.get(`effects.${i}.nature`)}>
          <SelectInput
            value={effect.nature}
            disabled={disabled}
            onChange={(nature) => update({ ...effect, nature })}
            options={natures.map((n) => ({ value: n.name, label: n.nameFr }))}
          />
        </Field>
      )}
      {effect.type === 'abilityChange' && (
        <Field label="Talent visé">
          <SelectInput
            value={effect.hidden ? 'hidden' : 'regular'}
            disabled={disabled}
            onChange={(v) => update({ ...effect, hidden: v === 'hidden' })}
            options={[
              { value: 'regular', label: 'Talent normal (au hasard, puis l’autre)' },
              { value: 'hidden', label: 'Talent caché' },
            ]}
          />
        </Field>
      )}
      {effect.type === 'fossil' && (
        <>
          <Field label="Pokémon" error={errors.get(`effects.${i}.speciesId`)}>
            <SpeciesSelect
              ctx={working.ctx}
              value={effect.speciesId}
              onChange={(speciesId) => update({ ...effect, speciesId, formId: null })}
              disabled={disabled}
            />
            <FormSelect
              speciesId={effect.speciesId}
              value={effect.formId}
              onChange={(formId) => update({ ...effect, formId })}
              disabled={disabled}
            />
          </Field>
          <Field label="Niveau" error={errors.get(`effects.${i}.level`)}>
            <NumberInput
              className="w-24"
              value={effect.level}
              min={1}
              max={100}
              disabled={disabled}
              onChange={(v) => update({ ...effect, level: v })}
            />
          </Field>
          <Field label="Restauration" error={errors.get(`effects.${i}.minutes`)}>
            <NumberInput
              className="w-32"
              value={effect.minutes}
              min={1}
              max={10_080}
              unit="min"
              disabled={disabled}
              onChange={(v) => update({ ...effect, minutes: v })}
            />
          </Field>
        </>
      )}
      {effect.type === 'berryPlant' && (
        <>
          <Field label="Pousse" error={errors.get(`effects.${i}.minutes`)}>
            <NumberInput
              className="w-32"
              value={effect.minutes}
              min={1}
              max={10_080}
              unit="min"
              disabled={disabled}
              onChange={(v) => update({ ...effect, minutes: v })}
            />
          </Field>
          <Field label="Baies récoltées" error={errors.get(`effects.${i}.minYield`)}>
            <span className="flex items-center gap-2">
              <NumberInput
                className="w-20"
                value={effect.minYield}
                min={1}
                max={99}
                disabled={disabled}
                onChange={(v) => update({ ...effect, minYield: v })}
              />
              à
              <NumberInput
                className="w-20"
                value={effect.maxYield}
                min={effect.minYield}
                max={99}
                disabled={disabled}
                onChange={(v) => update({ ...effect, maxYield: v })}
              />
            </span>
          </Field>
        </>
      )}
      {effect.type === 'megaEvolution' && (
        <Field label="Forme Méga" error={errors.get(`effects.${i}.formId`)}>
          <SelectInput
            value={String(effect.formId)}
            disabled={disabled}
            onChange={(v) => update({ ...effect, formId: Number(v) })}
            options={MEGA_FORMS.map((f) => ({ value: String(f.id), label: f.nameFr }))}
          />
        </Field>
      )}
      {effect.type === 'formChange' && (
        <Field label="Forme" error={errors.get(`effects.${i}.formId`)}>
          <SelectInput
            value={String(effect.formId)}
            disabled={disabled}
            onChange={(v) => update({ ...effect, formId: Number(v) })}
            options={HELD_FORMS.map((f) => ({ value: String(f.id), label: f.nameFr }))}
          />
        </Field>
      )}
    </>
  );
}

/** Champs d'un objet tenu à bonus : genre de bonus, type d'attaque, bonus au niveau maximal. */
function HeldBonusFields({
  effect,
  i,
  errors,
  update,
  disabled,
}: {
  effect: Extract<ItemEffect, { type: 'heldBonus' }>;
  i: number;
  errors: FieldErrors;
  update: (e: ItemEffect) => void;
  disabled: boolean;
}) {
  return (
    <>
      <Field label="Bonus" error={errors.get(`effects.${i}.bonus`)}>
        <SelectInput
          value={effect.bonus}
          disabled={disabled}
          onChange={(bonus) => {
            const { attackType, intervalSeconds, ...rest } = effect;
            update({
              ...rest,
              bonus,
              ...(bonus === 'typeDamage' && { attackType: attackType ?? 'normal' }),
              ...(bonus === 'hpRegen' && { intervalSeconds: intervalSeconds ?? 5 }),
            });
          }}
          options={HELD_BONUS_KINDS.map((k) => ({ value: k, label: HELD_BONUS_LABELS[k] }))}
        />
      </Field>
      {effect.bonus === 'typeDamage' && (
        <Field label="Type d’attaque" error={errors.get(`effects.${i}.attackType`)}>
          <TypeSelect
            value={effect.attackType ?? 'normal'}
            disabled={disabled}
            onChange={(attackType) => update({ ...effect, attackType })}
          />
        </Field>
      )}
      {effect.bonus === 'hpRegen' && (
        <Field label="Toutes les" error={errors.get(`effects.${i}.intervalSeconds`)}>
          <NumberInput
            className="w-24"
            value={effect.intervalSeconds ?? 5}
            min={1}
            max={60}
            unit="s"
            disabled={disabled}
            onChange={(intervalSeconds) => update({ ...effect, intervalSeconds })}
          />
        </Field>
      )}
      <Field label="Au niveau maximal" error={errors.get(`effects.${i}.percent`)}>
        <NumberInput
          className="w-32"
          value={effect.percent}
          min={0}
          max={1000}
          step={effect.bonus === 'hpRegen' ? 0.25 : 1}
          unit={effect.bonus === 'critChance' ? 'points' : '%'}
          disabled={disabled}
          onChange={(v) => update({ ...effect, percent: v })}
        />
      </Field>
    </>
  );
}

/** Champs d'un objet d'invocation : Pokémon invoqué, niveau, IV parfaits, et son combat. */
function SummonFields({
  ctx,
  effect,
  i,
  errors,
  update,
  disabled,
}: {
  ctx: GameContext;
  effect: Extract<ItemEffect, { type: 'summon' }>;
  i: number;
  errors: FieldErrors;
  update: (e: ItemEffect) => void;
  disabled: boolean;
}) {
  return (
    <div className="w-full space-y-3">
      <div className="flex flex-wrap items-end gap-3">
        <Field label="Pokémon invoqué" error={errors.get(`effects.${i}.speciesId`)}>
          <SpeciesSelect
            ctx={ctx}
            value={effect.speciesId}
            onChange={(speciesId) => update({ ...effect, speciesId, formId: null })}
            disabled={disabled}
          />
          <FormSelect
            speciesId={effect.speciesId}
            value={effect.formId}
            onChange={(formId) => update({ ...effect, formId })}
            disabled={disabled}
          />
        </Field>
        <Field label="Niveau" error={errors.get(`effects.${i}.level`)}>
          <NumberInput
            className="w-24"
            value={effect.level}
            min={1}
            max={100}
            disabled={disabled}
            onChange={(level) => update({ ...effect, level })}
          />
        </Field>
        <Field label="IV parfaits" error={errors.get(`effects.${i}.perfectIvs`)}>
          <NumberInput
            className="w-24"
            value={effect.perfectIvs}
            min={0}
            max={6}
            disabled={disabled}
            onChange={(perfectIvs) => update({ ...effect, perfectIvs })}
          />
        </Field>
      </div>
      <LegendaryBattleEditor
        value={effect.battle}
        rewardLevel={effect.level}
        weaknesses={typeWeaknesses(pokemonTypes(effect.speciesId, effect.formId))}
        onChange={(battle) => update({ ...effect, battle })}
        errors={errors}
        prefix={`effects.${i}.battle`}
        disabled={disabled}
      />
    </div>
  );
}
