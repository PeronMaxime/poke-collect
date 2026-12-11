import { useState } from 'react';
import { DEFAULT_CASINO_SETTINGS, SLOT_SYMBOLS, casinoSettingsSchema } from '@poke/content';
import type { CasinoPrize, CasinoSettings, SlotSymbol } from '@poke/content';
import { slotLineChance, slotReturnRate, slotSymbolShare } from '@poke/game-core';
import { WithWorkingVersion } from '../../components/EntityPage';
import { errorsUnder, Field, NumberInput, Section, validate } from '../../components/forms/fields';
import { ItemSelect, SpeciesSelect, UnlockEditor } from '../../components/forms/pickers';
import { SettingsPage } from '../../components/SettingsPage';
import type { WorkingVersion } from '../../lib/content';
import { useSaveBalance } from '../../lib/content';

/**
 * Page « Casino » : prix du jeton, jetons offerts à la première visite, mises, fréquence et gain
 * de chaque symbole de la machine à sous (taux de retour recalculé en direct), et lots échangés
 * contre des jetons (chacun proposé sans condition, ou une fois sa condition remplie).
 */

/** Nom de chaque symbole dans l'admin. */
const SYMBOL_LABELS: Record<SlotSymbol, string> = {
  seven: '7 (jackpot)',
  'big-nugget': 'Maxi Pépite',
  'big-mushroom': 'Gros Champi',
  'great-ball': 'Super Ball',
  berry: 'Baie Nanana',
};

/** Pourcentage lisible : « 97 % », « 0,06 % ». */
const percent = (value: number) =>
  `${(value * 100).toLocaleString('fr-FR', { maximumSignificantDigits: 3 })} %`;

/** Page « Casino » de l'admin. */
export function CasinoSettingsPage() {
  return (
    <WithWorkingVersion>
      {(w) => <CasinoEditor key={w.version.id} working={w} />}
    </WithWorkingVersion>
  );
}

/** État de l'éditeur : brouillon des réglages, validation, enregistrement. */
function useCasinoEditor({ working }: { working: WorkingVersion }) {
  const balance = working.content.balance;
  const initial = balance.casino;
  const [casino, setCasino] = useState<CasinoSettings>(initial);
  const save = useSaveBalance(working.version.id);
  const { valid, errors } = validate(casinoSettingsSchema, casino);
  const update = (patch: Partial<CasinoSettings>) => setCasino({ ...casino, ...patch });
  const updatePrize = (index: number, prize: CasinoPrize) =>
    update({ prizes: casino.prizes.map((p, i) => (i === index ? prize : p)) });
  return {
    working,
    casino,
    errors,
    valid,
    save,
    editable: working.editable,
    dirty: JSON.stringify(casino) !== JSON.stringify(initial),
    update,
    updatePrize,
    submit: () => save.mutate({ ...balance, casino }),
    cancel: () => setCasino(initial),
    resetMachine: () =>
      update({ bets: DEFAULT_CASINO_SETTINGS.bets, symbols: DEFAULT_CASINO_SETTINGS.symbols }),
  };
}

type CasinoEditorModel = ReturnType<typeof useCasinoEditor>;

function CasinoEditor({ working }: { working: WorkingVersion }) {
  const m = useCasinoEditor({ working });
  return (
    <SettingsPage
      title="Casino"
      description="Le casino (onglet débloqué dans Menu du jeu) : jetons achetés avec des Poké Dollars, machine à sous à cinq lignes (haut, milieu, bas, deux diagonales), et lots échangés contre des jetons. Chaque case de la grille est tirée indépendamment selon le poids des symboles ; une ligne de trois symboles identiques rapporte mise × gain."
      working={working}
      save={m.save}
      dirty={m.dirty}
      valid={m.valid}
      onCancel={m.cancel}
      onSave={m.submit}
      extraActions={
        <button className="btn-ghost" disabled={!m.editable} onClick={m.resetMachine}>
          Machine par défaut (97 %)
        </button>
      }
    >
      <CoinsSection m={m} />
      <MachineSection m={m} />
      <PrizesSection m={m} />
    </SettingsPage>
  );
}

/** Prix du jeton, jetons offerts et mises. */
function CoinsSection({ m }: { m: CasinoEditorModel }) {
  const { casino, errors, editable, update } = m;
  return (
    <Section title="Jetons">
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Prix d’un jeton" error={errors.get('coinPrice')}>
          <NumberInput
            value={casino.coinPrice}
            unit="₽"
            min={1}
            disabled={!editable}
            onChange={(coinPrice) => update({ coinPrice })}
          />
        </Field>
        <Field
          label="Jetons offerts"
          hint="Une seule fois, à la première visite du casino débloqué."
          error={errors.get('welcomeCoins')}
        >
          <NumberInput
            value={casino.welcomeCoins}
            min={0}
            disabled={!editable}
            onChange={(welcomeCoins) => update({ welcomeCoins })}
          />
        </Field>
        <Field
          label="Mises"
          hint="En jetons, séparées par des virgules (6 au plus)."
          error={errorsUnder(errors, 'bets')[0]}
        >
          <input
            className="input"
            defaultValue={casino.bets.join(', ')}
            key={casino.bets.join(',')}
            disabled={!editable}
            onBlur={(e) =>
              update({
                bets: e.target.value
                  .split(',')
                  .map((v) => Number(v.trim()))
                  .filter((v) => v !== 0),
              })
            }
          />
        </Field>
      </div>
    </Section>
  );
}

/** Symboles : poids, gain, chance par ligne et part du taux de retour. */
function MachineSection({ m }: { m: CasinoEditorModel }) {
  const { casino, editable, update } = m;
  const rate = slotReturnRate(casino);
  const setSymbol = (symbol: SlotSymbol, patch: Partial<CasinoSettings['symbols'][SlotSymbol]>) =>
    update({ symbols: { ...casino.symbols, [symbol]: { ...casino.symbols[symbol], ...patch } } });
  return (
    <Section title="Machine à sous">
      <p className={`text-sm font-semibold ${rate >= 1 ? 'text-red-600' : 'text-emerald-700'}`}>
        Taux de retour : {Number.isFinite(rate) ? percent(rate) : '—'} des mises en moyenne
        {rate >= 1 ? ' : le joueur gagne à coup sûr sur la durée !' : ''}
      </p>
      <table className="w-full text-sm">
        <thead className="text-left text-xs text-slate-500">
          <tr>
            <th className="py-1">Symbole</th>
            <th>Poids</th>
            <th>Gain (× mise)</th>
            <th>Chance par ligne</th>
            <th>Part du retour</th>
          </tr>
        </thead>
        <tbody>
          {SLOT_SYMBOLS.map((symbol) => {
            const chance = slotLineChance(casino, symbol);
            const share = slotSymbolShare(casino, symbol);
            return (
              <tr key={symbol} className="border-t border-slate-100 dark:border-slate-800">
                <td className="py-1.5">{SYMBOL_LABELS[symbol]}</td>
                <td>
                  <NumberInput
                    className="w-24"
                    value={casino.symbols[symbol].weight}
                    min={1}
                    disabled={!editable}
                    onChange={(weight) => setSymbol(symbol, { weight })}
                  />
                </td>
                <td>
                  <NumberInput
                    className="w-24"
                    value={casino.symbols[symbol].payout}
                    min={0}
                    disabled={!editable}
                    onChange={(payout) => setSymbol(symbol, { payout })}
                  />
                </td>
                <td>{chance > 0 ? `${percent(chance)} (1 sur ${Math.round(1 / chance)})` : '—'}</td>
                <td>{percent(share)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Section>
  );
}

/** Lots : objets ou Pokémon, prix en jetons. */
function PrizesSection({ m }: { m: CasinoEditorModel }) {
  const { casino, editable, update, updatePrize, working, errors } = m;
  const add = (reward: CasinoPrize['reward']) =>
    update({
      prizes: [...casino.prizes, { id: `lot-${casino.prizes.length + 1}`, reward, coins: 100 }],
    });
  const prizeError = errorsUnder(errors, 'prizes')[0];
  return (
    <Section title="Lots">
      {prizeError && <p className="text-sm text-red-600">{prizeError}</p>}
      <ul className="space-y-2">
        {casino.prizes.map((prize, i) => (
          <li
            key={i}
            className="flex flex-wrap items-end gap-2 border-b border-slate-100 pb-2 dark:border-slate-800"
          >
            <Field label="Identifiant">
              <input
                className="input w-36"
                value={prize.id}
                disabled={!editable}
                onChange={(e) => updatePrize(i, { ...prize, id: e.target.value })}
              />
            </Field>
            <PrizeRewardFields m={m} index={i} prize={prize} ctx={working.ctx} />
            <Field label="Prix">
              <NumberInput
                className="w-32"
                value={prize.coins}
                unit="jetons"
                min={1}
                disabled={!editable}
                onChange={(coins) => updatePrize(i, { ...prize, coins })}
              />
            </Field>
            {editable && (
              <button
                className="btn-ghost px-2"
                title="Retirer le lot"
                onClick={() => update({ prizes: casino.prizes.filter((_, j) => j !== i) })}
              >
                ✕
              </button>
            )}
            <Field label="Proposé quand" className="w-full">
              <UnlockEditor
                value={prize.unlock ?? { type: 'always' }}
                regions={working.ctx.regions}
                trainers={working.ctx.trainers}
                quests={working.ctx.quests}
                disabled={!editable}
                onChange={(unlock) => {
                  // « Toujours » : pas de condition enregistrée.
                  const { unlock: _old, ...rest } = prize;
                  updatePrize(i, unlock.type === 'always' ? rest : { ...rest, unlock });
                }}
              />
            </Field>
          </li>
        ))}
      </ul>
      {editable && (
        <div className="flex gap-2">
          <button
            className="btn-ghost"
            onClick={() => add({ type: 'item', itemId: 'rare-candy', quantity: 1 })}
          >
            + Lot d’objets
          </button>
          <button
            className="btn-ghost"
            onClick={() => add({ type: 'pokemon', speciesId: 137, level: 5 })}
          >
            + Lot Pokémon
          </button>
        </div>
      )}
    </Section>
  );
}

/** Ce que donne un lot : objet et quantité, ou espèce et niveau. */
function PrizeRewardFields({
  m,
  index,
  prize,
  ctx,
}: {
  m: CasinoEditorModel;
  index: number;
  prize: CasinoPrize;
  ctx: WorkingVersion['ctx'];
}) {
  const { editable, updatePrize } = m;
  const { reward } = prize;
  const set = (patch: Partial<typeof reward>) =>
    updatePrize(index, { ...prize, reward: { ...reward, ...patch } as CasinoPrize['reward'] });
  if (reward.type === 'item') {
    return (
      <>
        <Field label="Objet">
          <ItemSelect
            ctx={ctx}
            value={reward.itemId}
            disabled={!editable}
            onChange={(itemId) => itemId && set({ itemId })}
          />
        </Field>
        <Field label="Quantité">
          <NumberInput
            className="w-20"
            value={reward.quantity}
            min={1}
            disabled={!editable}
            onChange={(quantity) => set({ quantity })}
          />
        </Field>
      </>
    );
  }
  return (
    <>
      <Field label="Pokémon">
        <SpeciesSelect
          ctx={ctx}
          value={reward.speciesId}
          disabled={!editable}
          onChange={(speciesId) => set({ speciesId })}
        />
      </Field>
      <Field label="Niveau">
        <NumberInput
          className="w-20"
          value={reward.level}
          min={1}
          max={100}
          disabled={!editable}
          onChange={(level) => set({ level })}
        />
      </Field>
    </>
  );
}
