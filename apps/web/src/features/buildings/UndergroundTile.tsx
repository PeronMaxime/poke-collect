/**
 * Fenêtre réduite des souterrains : la galerie (fouille en cours, avec la zone où creusent les
 * Pokémon, terminée ou galerie libre), le départ d'une fouille et la réclamation.
 */
import type { GameContext } from '@poke/game-core';
import type { ClaimDigsResponse, PokemonDto, UndergroundDigDto } from '@poke/shared';
import { ProgressBar } from '../../components/ui';
import { errorText, stacksText } from '../../lib/labels';
import { DigDialog } from '../underground/DigDialog';
import { Diggers } from '../underground/Diggers';
import { digStatus, useUndergroundState } from '../underground/useUndergroundState';
import { PickaxeIcon } from './tileIcons';
import {
  Badge,
  FREE_PLACE,
  HOVER_PRIMARY,
  SMALL_BTN,
  Tile,
  TileFooter,
  shortCountdown,
} from './tileParts';

/** Résumé du pied de la fenêtre : dernière trouvaille, ou fouille terminée. */
function footerText(ctx: GameContext, found: ClaimDigsResponse | null, ready: number) {
  if (found) return found.loot.length > 0 ? stacksText(ctx, found.loot) : 'Rien trouvé cette fois';
  if (ready > 0) return 'Fouille terminée';
  return undefined;
}

/** Fenêtre des souterrains dans la colonne des bâtiments. */
export function UndergroundTile({ ctx }: { ctx: GameContext }) {
  const t = useUndergroundState(5000);
  return (
    <>
      <Tile
        tab="underground"
        title="Souterrains"
        icon={<PickaxeIcon />}
        badge={<Badge count={t.ready} />}
      >
        {t.loaded && (
          <GalleryRow
            ctx={ctx}
            dig={t.dig}
            members={t.dig ? t.membersOf(t.dig) : []}
            serverNow={t.serverNow}
            onLaunch={() => t.setLaunching(true)}
          />
        )}
        <TileFooter text={footerText(ctx, t.found, t.ready)}>
          {t.ready > 0 && (
            <button
              className={`btn-primary ${SMALL_BTN} ${HOVER_PRIMARY}`}
              disabled={t.claim.isPending}
              onClick={() => t.claim.mutate()}
            >
              {t.claim.isPending ? 'Remontée…' : 'Récupérer'}
            </button>
          )}
        </TileFooter>
        {t.claim.error && <p className="text-xs text-red-600">{errorText(t.claim.error)}</p>}
      </Tile>
      {t.launching && <DigDialog ctx={ctx} openTierIds={t.openTierIds} onClose={t.closeLaunch} />}
    </>
  );
}

/** La galerie : Pokémon, zone et avancement de la fouille, ou galerie libre (départ). */
function GalleryRow({
  ctx,
  dig,
  members,
  serverNow,
  onLaunch,
}: {
  ctx: GameContext;
  dig: UndergroundDigDto | null;
  members: readonly PokemonDto[];
  serverNow: number;
  onLaunch: () => void;
}) {
  if (!dig) {
    return (
      <button
        type="button"
        onClick={onLaunch}
        className={`grid h-12 w-full place-items-center rounded-md text-sm transition hover:border-brand-500 hover:text-brand-500 ${FREE_PLACE}`}
      >
        + Envoyer creuser
      </button>
    );
  }
  const { start, end, done, here } = digStatus(ctx, dig, serverNow);
  return (
    <div
      className={`flex w-full items-center gap-2 rounded-md border-2 border-ink p-1.5 ${done ? 'bg-done' : 'bg-tile'}`}
    >
      <Diggers members={members} size={36} walking={!done} className="shrink-0 px-1" />
      <span className="min-w-0 flex-1">
        <span className="flex justify-between gap-1 text-xs">
          <span className="truncate font-medium">{here}</span>
          <span className="shrink-0 font-mono text-slate-500">
            {done ? 'Terminée !' : shortCountdown(end - serverNow)}
          </span>
        </span>
        <ProgressBar
          className="mt-1 h-2"
          value={(serverNow - start) / (end - start)}
          barClassName="bg-[#c09048]"
        />
      </span>
    </div>
  );
}
