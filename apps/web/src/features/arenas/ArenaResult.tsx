/** Fenêtre du résultat d'un combat d'arène, vu du challenger. */
import type { GameContext } from '@poke/game-core';
import type { ArenaBattleDto, ArenaRatingsDto } from '@poke/shared';
import { Modal } from '../../components/ui';
import { LAUNCH_DIALOG_CLASS, ResultFrame } from '../common/dialogParts';
import { CombatOutcome, CombatResultDetails } from '../dungeons/DungeonResult';
import { formatBattlePoints, formatRenown, formatRenownDelta } from './arenaTexts';

/** Résultat d'un combat d'arène : issue, renommée de dresseur, Points Combat, XP et K.O. */
export function ArenaResult({
  ctx,
  battle,
  ratings,
  onClose,
}: {
  ctx: GameContext;
  battle: ArenaBattleDto | null;
  /** Renommées après le combat (inconnues pour un combat réglé en ton absence). */
  ratings: ArenaRatingsDto | null;
  onClose: () => void;
}) {
  const result = battle?.result;
  return (
    <Modal
      closeButton={false}
      open={!!result}
      onClose={onClose}
      wide
      className={LAUNCH_DIALOG_CLASS}
    >
      {battle && result && (
        <ResultFrame title={`Arène de ${battle.championName}`} onClose={onClose}>
          <CombatOutcome
            outcome={result.outcome}
            portrait={null}
            subtitle={`${result.defeated} / ${battle.setup.enemies.length} Pokémon de l’arène vaincus`}
          />
          <CombatResultDetails
            ctx={ctx}
            result={{ ...result, money: 0, loot: [] }}
            currency={null}
            extraRewards={
              <>
                <li
                  className={`font-semibold ${result.renownDelta >= 0 ? 'text-emerald-700 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'}`}
                >
                  {formatRenownDelta(result.renownDelta)} renommée de dresseur (
                  {formatRenown(ratings?.trainerRenown ?? result.renownAfter)})
                </li>
                {result.battlePoints > 0 && (
                  <li className="text-lg font-bold text-amber-700 dark:text-[#f8d878]">
                    +{formatBattlePoints(result.battlePoints)}
                  </li>
                )}
                {ratings && (
                  <li className="text-xs text-slate-500">
                    Points Combat : {formatBattlePoints(ratings.battlePoints)}
                  </li>
                )}
              </>
            }
          />
        </ResultFrame>
      )}
    </Modal>
  );
}
