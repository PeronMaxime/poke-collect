import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { charmMultiplier } from '@poke/game-core';
import type { GameContext } from '@poke/game-core';
import type {
  HeldItemInput,
  HeldItemStockDto,
  InventoryEntryDto,
  OpenChestResponse,
  PokemonDto,
  UpgradeHeldItemResponse,
} from '@poke/shared';
import { api } from '../api';
import { keys } from './keys';

/**
 * Le Sac du joueur, et les objets tenus à bonus (donnés aux Pokémon, améliorés).
 */

// Les Balls des expéditions en cours sont retirées du sac au fil des rencontres : sac et
// expéditions se rechargent régulièrement pour suivre le stock.
export const useInventory = () =>
  useQuery({
    queryKey: keys.inventory,
    queryFn: () => api<InventoryEntryDto[]>('/api/inventory'),
    refetchInterval: 60_000,
  });

/** Quantité possédée de chaque objet du sac (0 si absent). */
export function useItemQuantities(): (itemId: string) => number {
  const inventory = useInventory();
  return useMemo(() => {
    const stock = new Map((inventory.data ?? []).map((i) => [i.itemId, i.quantity]));
    return (itemId: string) => stock.get(itemId) ?? 0;
  }, [inventory.data]);
}

/** Objets tenus améliorés (niveau 2 et plus) qu'aucun Pokémon ne tient. */
export const useHeldItemStock = () =>
  useQuery({
    queryKey: keys.heldItems,
    queryFn: () => api<HeldItemStockDto[]>('/api/held-items'),
  });

/** Multiplicateur du Charme Chroma possédé (1 = aucun). */
export function useShinyCharm(ctx: GameContext | undefined): number {
  const inventory = useInventory();
  return useMemo(
    () =>
      ctx
        ? charmMultiplier(
            ctx,
            (inventory.data ?? []).filter((i) => i.quantity > 0).map((i) => i.itemId),
          )
        : 1,
    [ctx, inventory.data],
  );
}

// --- Requêtes d'action ---------------------------------------------------------------------

/** Ouvre `count` coffres du sac. */
export const openChest = (itemId: string, count: number) =>
  api<OpenChestResponse>('/api/items/open-chest', { method: 'POST', json: { itemId, count } });

/** Donne au Pokémon un objet à tenir (niveau 1 : du Sac) ; celui qu'il tenait revient au Sac. */
export const holdItem = (pokemonId: string, input: HeldItemInput) =>
  api<PokemonDto>(`/api/pokemon/${pokemonId}/held-item`, { method: 'PUT', json: input });

/** Reprend l'objet tenu du Pokémon. */
export const removeHeldItem = (pokemonId: string) =>
  api<PokemonDto>(`/api/pokemon/${pokemonId}/held-item`, { method: 'DELETE' });

/** Améliore l'objet que tient le Pokémon. */
export const upgradePokemonHeldItem = (pokemonId: string) =>
  api<PokemonDto>(`/api/pokemon/${pokemonId}/held-item/upgrade`, { method: 'POST' });

/** Améliore un exemplaire du Sac, à ce niveau. */
export const upgradeBagHeldItem = (input: HeldItemInput) =>
  api<UpgradeHeldItemResponse>('/api/held-items/upgrade', { method: 'POST', json: input });
