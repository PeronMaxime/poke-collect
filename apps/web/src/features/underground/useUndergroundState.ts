/**
 * État des souterrains commun à l'onglet et à sa fenêtre réduite : la fouille de la galerie (en
 * cours, terminée ou aucune), ses Pokémon, la réclamation (et sa fenêtre de retour) et la fenêtre
 * de départ.
 */
import { useCallback, useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { undergroundZones, zoneIndexAt } from '@poke/game-core';
import type { GameContext } from '@poke/game-core';
import type { ClaimDigsResponse, UndergroundDigDto } from '@poke/shared';
import { useNow } from '../../components/ui';
import {
  claimDigs,
  keys,
  readyDigCount,
  refresh,
  serverOffset,
  usePokemon,
  useUnderground,
} from '../../lib/queries';
import type { DigFound } from './DigReveal';
import { zoneName } from './TierBar';

const NO_TIERS: readonly string[] = [];

/**
 * Où en est une fouille à l'heure du serveur `serverNow` (ms) : bornes, fin atteinte, minutes
 * creusées (au plus la durée), zone où creusent les Pokémon et, s'ils doivent encore descendre
 * avant la fin, la suivante et les minutes qui les en séparent.
 */
export function digStatus(ctx: GameContext, dig: UndergroundDigDto, serverNow: number) {
  const start = Date.parse(dig.startedAt);
  const end = Date.parse(dig.endsAt);
  const elapsed = Math.min(dig.minutes, Math.max(0, (serverNow - start) / 60_000));
  const zones = undergroundZones(ctx.balance.underground, dig.bonuses.descent, dig.route);
  const i = zoneIndexAt(zones, elapsed);
  const next = zones[i + 1];
  return {
    start,
    end,
    done: serverNow >= end,
    elapsed,
    here: zoneName(zones[i]!),
    next:
      next && next.from < dig.minutes ? { name: zoneName(next), in: next.from - elapsed } : null,
  };
}

/**
 * Souterrains vus depuis le jeu, l'horloge avançant toutes les `tickMs` millisecondes. Les
 * références stables (`openTierIds`, `closeLaunch`) évitent de redessiner la fenêtre de départ à
 * chaque seconde.
 */
export function useUndergroundState(tickMs?: number) {
  const queryClient = useQueryClient();
  const underground = useUnderground();
  const pokemon = usePokemon();
  const now = useNow(tickMs);
  // Retour de la dernière fouille réclamée : sa fenêtre est ouverte tant qu'il n'est pas nul.
  const [found, setFound] = useState<DigFound | null>(null);
  // Galerie libre cliquée : fenêtre de départ.
  const [launching, setLaunching] = useState(false);
  const closeLaunch = useCallback(() => setLaunching(false), []);
  const byId = useMemo(() => new Map((pokemon.data ?? []).map((p) => [p.id, p])), [pokemon.data]);
  const membersOf = (d: UndergroundDigDto) => d.pokemonIds.flatMap((id) => byId.get(id) ?? []);
  /** Ce que la fenêtre de retour garde d'une fouille : ses Pokémon et de quoi la relancer. */
  const returnOf = (d: UndergroundDigDto | null): Omit<DigFound, keyof ClaimDigsResponse> => ({
    members: d ? membersOf(d) : [],
    relaunch: d ? { pokemonIds: d.pokemonIds, minutes: d.minutes, route: d.route } : null,
  });

  const data = underground.data;
  const serverNow = now + serverOffset(data, underground.dataUpdatedAt);
  const dig = data?.dig ?? null;
  // La fouille est lue au clic, avant que la réclamation ne la fasse disparaître.
  const claim = useMutation({
    mutationFn: async (back: ReturnType<typeof returnOf>) => ({ ...(await claimDigs()), ...back }),
    onSuccess: (data) => {
      setFound(data);
      return refresh(queryClient, keys.underground, keys.pokemon, keys.inventory);
    },
  });
  return {
    serverNow,
    /** Chargé : sans données, la galerie n'est montrée ni libre ni occupée. */
    loaded: !!data,
    dig,
    openTierIds: data?.openTierIds ?? NO_TIERS,
    ready: readyDigCount(dig, serverNow),
    /** Pokémon d'une fouille, dans l'ordre de l'équipe (ceux qui n'existent plus sont omis). */
    membersOf,
    /** Pokémon et départ d'une fouille, pour la fenêtre de retour (`found`). */
    returnOf,
    found,
    setFound,
    launching,
    setLaunching,
    closeLaunch,
    claim,
    /** Réclame la fouille terminée ; son résultat ouvre la fenêtre de retour (`found`). */
    claimNow: () => claim.mutate(returnOf(dig)),
  };
}
