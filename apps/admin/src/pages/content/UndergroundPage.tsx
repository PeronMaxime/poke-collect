/**
 * Page « Souterrains » : Pokémon envoyés, durées des fouilles et zones d'objets, rangées par palier
 * (`balance.underground`) ; un palier à plusieurs zones en fait choisir une au départ de chaque
 * fouille. Chaque zone peut avoir des butins supplémentaires à condition (fossiles d'une région,
 * une fois la région débloquée). Une seule galerie, sans réglage.
 */
import { useState } from 'react';
import { undergroundSettingsSchema } from '@poke/content';
import type {
  LootTable,
  UndergroundExtraLoot,
  UndergroundSettings,
  UndergroundTier,
  UnlockCondition,
} from '@poke/content';
import { WithWorkingVersion } from '../../components/EntityPage';
import { SettingsPage } from '../../components/SettingsPage';
import {
  Field,
  NumberInput,
  TextInput,
  Toggle,
  errorsUnder,
  validate,
} from '../../components/forms/fields';
import { ItemIcon, TypeSelect, UnlockEditor } from '../../components/forms/pickers';
import type { WorkingVersion } from '../../lib/content';
import { useSaveBalance } from '../../lib/content';

/** Page des souterrains, sur la version de travail. */
export function UndergroundPage() {
  return (
    <WithWorkingVersion>
      {(w) => <UndergroundEditor key={w.version.id} working={w} />}
    </WithWorkingVersion>
  );
}

/** État de l'éditeur : brouillon des réglages, validité, enregistrement. */
function useUndergroundEditor({ working }: { working: WorkingVersion }) {
  const balance = working.content.balance;
  const initial = balance.underground;
  const [draft, setDraft] = useState<UndergroundSettings>(initial);
  const save = useSaveBalance(working.version.id);
  const { valid, errors } = validate(undergroundSettingsSchema, draft);
  const dirty = JSON.stringify(draft) !== JSON.stringify(initial);
  const disabled = !working.editable;
  const set = (patch: Partial<UndergroundSettings>) => setDraft({ ...draft, ...patch });
  const setTiers = (tiers: UndergroundTier[]) => set({ tiers });
  const updateTier = (i: number, patch: Partial<UndergroundTier>) =>
    setTiers(withTierPatch(draft.tiers, i, patch));
  const addTier = () =>
    setTiers([
      ...draft.tiers,
      {
        id: `zone-${draft.tiers.length + 1}`,
        name: `Zone ${draft.tiers.length + 1}`,
        level: Math.max(0, ...draft.tiers.map((t) => t.level)) + 1,
        minMinutes: draft.maxMinutes,
        lootTableId: working.content.lootTables[0]?.id ?? '',
      },
    ]);
  const removeTier = (i: number) => setTiers(draft.tiers.filter((_, j) => j !== i));
  const submit = () => save.mutate({ ...balance, underground: draft });
  const cancel = () => setDraft(initial);
  return {
    working,
    draft,
    errors,
    set,
    updateTier,
    addTier,
    removeTier,
    save,
    dirty,
    disabled,
    valid,
    submit,
    cancel,
  };
}

/** Ce qu'affichent les pièces de `UndergroundEditor`. */
type UndergroundEditorModel = ReturnType<typeof useUndergroundEditor>;

function UndergroundEditor({ working }: { working: WorkingVersion }) {
  const m = useUndergroundEditor({ working });
  return (
    <SettingsPage
      title="Souterrains"
      description="Les Pokémon du type exigé creusent dans l’unique galerie pendant une durée choisie au départ, en descendant de zone en zone (une par palier). Un coup de pioche par Pokémon à intervalle régulier, qui ne tire que dans la table de la zone où ils se trouvent à ce moment."
      working={working}
      save={m.save}
      dirty={m.dirty}
      valid={m.valid}
      onCancel={m.cancel}
      onSave={m.submit}
    >
      <DigSettings m={m} />
      <TiersEditor m={m} />
    </SettingsPage>
  );
}

/** Pokémon envoyés et durées. */
function DigSettings({ m }: { m: UndergroundEditorModel }) {
  const { draft, set, disabled, errors } = m;
  return (
    <fieldset className="card grid gap-4 sm:grid-cols-3">
      <legend className="sr-only">Fouilles</legend>
      <Field
        label="Type exigé"
        hint="Chaque Pokémon envoyé doit l’avoir (forme comprise)."
        error={errors.get('requiredType')}
      >
        <TypeSelect
          value={draft.requiredType}
          disabled={disabled}
          onChange={(requiredType) => set({ requiredType })}
        />
      </Field>
      <Field label="Pokémon envoyés" error={errors.get('maxTeamSize')}>
        <NumberInput
          value={draft.maxTeamSize}
          min={1}
          max={6}
          disabled={disabled}
          onChange={(maxTeamSize) => set({ maxTeamSize })}
        />
      </Field>
      <Field
        label="Un coup de pioche toutes les"
        hint="Par Pokémon envoyé."
        error={errors.get('digMinutes')}
      >
        <NumberInput
          value={draft.digMinutes}
          min={1}
          unit="min"
          disabled={disabled}
          onChange={(digMinutes) => set({ digMinutes })}
        />
      </Field>
      <Field label="Durée minimale" error={errors.get('minMinutes')}>
        <NumberInput
          value={draft.minMinutes}
          min={1}
          max={10_080}
          unit="min"
          disabled={disabled}
          onChange={(minMinutes) => set({ minMinutes })}
        />
      </Field>
      <Field label="Durée maximale" error={errors.get('maxMinutes')}>
        <NumberInput
          value={draft.maxMinutes}
          min={1}
          max={10_080}
          unit="min"
          disabled={disabled}
          onChange={(maxMinutes) => set({ maxMinutes })}
        />
      </Field>
    </fieldset>
  );
}

/**
 * Applique une modification à une zone en gardant une durée d'entrée par palier : la durée change
 * pour toutes les zones du palier ; une zone qui change de palier prend celle de son nouveau palier
 * (s'il a déjà des zones).
 */
function withTierPatch(
  tiers: UndergroundTier[],
  index: number,
  patch: Partial<UndergroundTier>,
): UndergroundTier[] {
  const edited = { ...tiers[index]!, ...patch };
  if (patch.level !== undefined && patch.minMinutes === undefined) {
    const peer = tiers.find((t, j) => j !== index && t.level === patch.level);
    if (peer) edited.minMinutes = peer.minMinutes;
  }
  return tiers.map((t, j) => {
    if (j === index) return edited;
    return patch.minMinutes !== undefined && t.level === edited.level
      ? { ...t, minMinutes: patch.minMinutes }
      : t;
  });
}

/** Zones : nom, palier, durée d'entrée, table de butin et condition d'ouverture éventuelle. */
function TiersEditor({ m }: { m: UndergroundEditorModel }) {
  const { draft, disabled, addTier, errors } = m;
  return (
    <section className="card space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-semibold">Zones d’objets, par palier</h2>
        {!disabled && (
          <button className="btn-ghost" onClick={addTier}>
            Ajouter une zone
          </button>
        )}
      </div>
      <p className="text-sm text-slate-500">
        Les Pokémon descendent de palier en palier : ils arrivent dans un palier après sa durée
        d’entrée (0 = dès le départ, la même pour toutes ses zones) et y restent jusqu’au palier
        suivant ; leurs coups de pioche n’y tirent que dans la table de la zone choisie. Au départ
        d’une fouille, le joueur choisit une zone par palier (son parcours) ; la première zone d’un
        palier dans cette liste est celle par défaut. Une condition réserve une zone aux joueurs qui
        la remplissent au départ : sinon, elle ne se choisit pas (la zone par défaut se traverse
        quand même, sans rien rapporter). Les objets et leurs chances se règlent dans la table de
        butin de chaque zone.
      </p>
      {errors.get('tiers') && <p className="text-sm text-red-600">{errors.get('tiers')}</p>}
      {draft.tiers.length === 0 && <p className="text-sm text-slate-500">Aucune zone.</p>}
      <ul className="space-y-3">
        {draft.tiers.map((tier, i) => (
          <TierRow key={i} m={m} tier={tier} index={i} />
        ))}
      </ul>
    </section>
  );
}

/** Une zone et l'aperçu des objets de sa table. */
function TierRow({
  m,
  tier,
  index,
}: {
  m: UndergroundEditorModel;
  tier: UndergroundTier;
  index: number;
}) {
  const { working, disabled, updateTier, removeTier, errors } = m;
  const update = (patch: Partial<UndergroundTier>) => updateTier(index, patch);
  const tables = working.content.lootTables;
  const table = tables.find((t) => t.id === tier.lootTableId);
  const at = (field: string) => errors.get(`tiers.${index}.${field}`);
  const unlockError = errorsUnder(errors, `tiers.${index}.unlock`)[0];
  return (
    <li className="space-y-3 rounded-lg border border-slate-200 p-3 dark:border-slate-800">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Field label="Identifiant" error={at('id')}>
          <TextInput value={tier.id} disabled={disabled} onChange={(id) => update({ id })} />
        </Field>
        <Field label="Nom" error={at('name')}>
          <TextInput value={tier.name} disabled={disabled} onChange={(name) => update({ name })} />
        </Field>
        <Field label="Palier" hint="1 = le premier traversé." error={at('level')}>
          <NumberInput
            value={tier.level}
            min={1}
            max={20}
            disabled={disabled}
            onChange={(level) => update({ level })}
          />
        </Field>
        <Field
          label="Les Pokémon y arrivent après"
          hint="Commune aux zones du palier."
          error={at('minMinutes')}
        >
          <NumberInput
            value={tier.minMinutes}
            min={0}
            max={10_080}
            unit="min"
            disabled={disabled}
            onChange={(minMinutes) => update({ minMinutes })}
          />
        </Field>
        <Field label="Table de butin" error={at('lootTableId')}>
          <TableSelect
            value={tier.lootTableId}
            tables={tables}
            disabled={disabled}
            onChange={(lootTableId) => update({ lootTableId })}
          />
        </Field>
      </div>
      {table && <TablePreview m={m} table={table} />}
      <div className="flex flex-wrap items-center gap-3">
        <Toggle
          checked={!!tier.unlock}
          disabled={disabled}
          label="Réservé sous condition"
          onChange={(on) =>
            update({ unlock: on ? { type: 'regionUnlocked', regionId: '' } : undefined })
          }
        />
        {tier.unlock && (
          <UnlockEditor
            value={tier.unlock}
            onChange={(unlock: UnlockCondition) => update({ unlock })}
            regions={working.content.regions}
            trainers={working.content.trainers}
            quests={working.content.quests}
            disabled={disabled}
          />
        )}
        {unlockError && <p className="text-sm text-red-600">{unlockError}</p>}
        {!disabled && (
          <button className="btn-ghost ml-auto text-red-600" onClick={() => removeTier(index)}>
            Retirer
          </button>
        )}
      </div>
      <ExtraLootEditor m={m} tier={tier} index={index} />
    </li>
  );
}

/** Choix d'une table de butin ; une table inconnue reste affichée telle quelle. */
function TableSelect({
  value,
  tables,
  disabled,
  onChange,
}: {
  value: string;
  tables: LootTable[];
  disabled: boolean;
  onChange: (id: string) => void;
}) {
  return (
    <select
      className="input"
      value={value}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
    >
      {!tables.some((t) => t.id === value) && <option value={value}>{value} (inconnue)</option>}
      {tables.map((t) => (
        <option key={t.id} value={t.id}>
          {t.name}
        </option>
      ))}
    </select>
  );
}

/** Objets d'une table et leur chance par coup de pioche. */
function TablePreview({ m, table }: { m: UndergroundEditorModel; table: LootTable }) {
  return (
    <p className="flex flex-wrap items-center gap-1 text-xs text-slate-500">
      {table.entries.map((e) => (
        <span key={e.itemId} className="inline-flex items-center gap-0.5">
          <ItemIcon ctx={m.working.ctx} id={e.itemId} size={20} />
          {Math.round(e.chance * 1000) / 10} %
        </span>
      ))}
    </p>
  );
}

/**
 * Butins supplémentaires d'une zone : une table tirée en plus à chaque coup de pioche, pour les
 * joueurs qui remplissent sa condition au départ de la fouille.
 */
function ExtraLootEditor({
  m,
  tier,
  index,
}: {
  m: UndergroundEditorModel;
  tier: UndergroundTier;
  index: number;
}) {
  const { working, disabled, updateTier, errors } = m;
  const extras = tier.extraLoot ?? [];
  const tables = working.content.lootTables;
  const setExtras = (list: UndergroundExtraLoot[]) =>
    updateTier(index, { extraLoot: list.length > 0 ? list : undefined });
  const patch = (j: number, change: Partial<UndergroundExtraLoot>) =>
    setExtras(extras.map((e, k) => (k === j ? { ...e, ...change } : e)));
  const add = () =>
    setExtras([
      ...extras,
      {
        id: `${tier.id}-butin-${extras.length + 1}`,
        lootTableId: tables[0]?.id ?? '',
        unlock: { type: 'regionUnlocked', regionId: '' },
      },
    ]);
  if (extras.length === 0 && disabled) return null;
  return (
    <div className="space-y-2 border-t border-slate-200 pt-2 dark:border-slate-800">
      <p className="text-xs text-slate-500">
        Butins supplémentaires : une table tirée en plus à chaque coup de pioche dans cette zone,
        seulement pour les joueurs qui remplissent la condition au départ (fossiles d’une région une
        fois la région débloquée).
      </p>
      {extras.map((extra, j) => {
        const table = tables.find((t) => t.id === extra.lootTableId);
        const path = `tiers.${index}.extraLoot.${j}`;
        return (
          <div key={j} className="flex flex-wrap items-end gap-3">
            <Field label="Identifiant" error={errors.get(`${path}.id`)}>
              <TextInput value={extra.id} disabled={disabled} onChange={(id) => patch(j, { id })} />
            </Field>
            <Field label="Table de butin" error={errors.get(`${path}.lootTableId`)}>
              <TableSelect
                value={extra.lootTableId}
                tables={tables}
                disabled={disabled}
                onChange={(lootTableId) => patch(j, { lootTableId })}
              />
            </Field>
            <UnlockEditor
              value={extra.unlock}
              onChange={(unlock: UnlockCondition) => patch(j, { unlock })}
              regions={working.content.regions}
              trainers={working.content.trainers}
              quests={working.content.quests}
              disabled={disabled}
            />
            {!disabled && (
              <button
                className="btn-ghost text-red-600"
                onClick={() => setExtras(extras.filter((_, k) => k !== j))}
              >
                Retirer
              </button>
            )}
            {table && <TablePreview m={m} table={table} />}
          </div>
        );
      })}
      {!disabled && (
        <button className="btn-ghost text-sm" onClick={add}>
          Ajouter un butin supplémentaire
        </button>
      )}
    </div>
  );
}
