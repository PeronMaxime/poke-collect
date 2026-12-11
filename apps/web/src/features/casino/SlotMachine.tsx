/**
 * Machine à sous : la borne (`SlotCabinet`) au centre, qui affiche elle-même le gain de la
 * partie, et la table des gains à droite.
 */
import { SLOT_SYMBOLS } from '@poke/content';
import { slotReturnRate } from '@poke/game-core';
import type { GameContext } from '@poke/game-core';
import { errorText, formatCoins, formatPercent } from '../../lib/labels';
import { Notice } from '../buildings/BuildingParts';
import { SlotCabinet } from './SlotCabinet';
import { SlotSymbolIcon } from './SlotSymbolIcon';
import type { SlotMachineModel } from './useSlotMachine';

/** Machine à sous complète (voir l'en-tête du fichier). */
export function SlotMachine({
  ctx,
  m,
  coins,
}: {
  ctx: GameContext;
  m: SlotMachineModel;
  coins: number;
}) {
  return (
    // Côte à côte dès que la section a la place (borne 26,5 rem + table 20 rem) : la borne reste
    // au centre tant que les deux colonnes latérales tiennent la table, puis se décale à gauche.
    <div className="@container">
      <div className="grid items-start gap-6 @min-[50rem]:grid-cols-[minmax(0,1fr)_26.5rem_minmax(20rem,1fr)]">
        <div className="flex w-full flex-col items-center gap-3 @min-[50rem]:col-start-2">
          <SlotCabinet ctx={ctx} m={m} canPlay={coins >= m.bet} />
          {m.error && <Notice tone="bad">{errorText(m.error)}</Notice>}
        </div>
        <Paytable ctx={ctx} bet={m.bet} />
      </div>
    </div>
  );
}

/** Gain de chaque symbole aligné trois fois, pour la mise choisie. */
function Paytable({ ctx, bet }: { ctx: GameContext; bet: number }) {
  const settings = ctx.balance.casino;
  return (
    <div className="tile mx-auto w-full max-w-80 p-4 @min-[50rem]:mx-0 @min-[50rem]:justify-self-end">
      <h3 className="mb-2 text-center text-xl font-bold">Gains par ligne</h3>
      <ul className="space-y-1.5">
        {SLOT_SYMBOLS.map((symbol) => (
          <li key={symbol} className="flex items-center justify-between gap-3">
            <span className="flex items-center">
              {[0, 1, 2].map((i) => (
                <SlotSymbolIcon key={i} ctx={ctx} symbol={symbol} size={36} />
              ))}
            </span>
            <span className="whitespace-nowrap font-mono text-lg font-bold">
              {formatCoins(settings.symbols[symbol].payout * bet)}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-base leading-snug text-slate-500 dark:text-slate-400">
        Chaque partie joue les cinq lignes : haut, milieu, bas et les deux diagonales. Plusieurs
        lignes peuvent gagner à la fois. La machine rend en moyenne{' '}
        {formatPercent(slotReturnRate(settings))} des mises.
      </p>
    </div>
  );
}
