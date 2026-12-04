import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { heldItemInputSchema } from '@poke/shared';
import type { HeldItemStockDto, PokemonDto, UpgradeHeldItemResponse } from '@poke/shared';
import {
  holdItem,
  removeHeldItem,
  upgradeBagHeldItem,
  upgradePokemonHeldItem,
} from '../game/held-items';
import { listHeldItemStock, toPokemonDto } from '../game/store';
import { currentUserId } from './deps';
import type { RouteDeps } from './deps';

/**
 * Routes des objets tenus à bonus : les donner à un Pokémon, les lui reprendre, les améliorer, et
 * la liste des exemplaires améliorés du Sac. Chaque route valide sa requête, appelle le module de
 * jeu et répond.
 */

const uuidParams = z.object({ id: z.uuid() });

/** Objets tenus : sur un Pokémon du PC ou dans le Sac. */
export async function heldItemRoutes(app: FastifyInstance, { db, content, hooks, now }: RouteDeps) {
  app.addHook('preHandler', hooks.requireUser);

  /** Exemplaires améliorés (niveau 2 et plus) qu'aucun Pokémon ne tient. */
  app.get('/api/held-items', async (request): Promise<HeldItemStockDto[]> =>
    listHeldItemStock(db, currentUserId(request)),
  );

  /** Améliore un exemplaire du Sac (niveau donné) contre des exemplaires au niveau 1. */
  app.post('/api/held-items/upgrade', async (request): Promise<UpgradeHeldItemResponse> => {
    const input = heldItemInputSchema.parse(request.body);
    return upgradeBagHeldItem(db, content, currentUserId(request), input);
  });

  /** Donne un objet à tenir au Pokémon ; celui qu'il tenait revient au Sac. */
  app.put('/api/pokemon/:id/held-item', async (request): Promise<PokemonDto> => {
    const { id } = uuidParams.parse(request.params);
    const input = heldItemInputSchema.parse(request.body);
    return toPokemonDto(await holdItem(db, content, currentUserId(request), id, input, now()));
  });

  /** Reprend l'objet tenu du Pokémon. */
  app.delete('/api/pokemon/:id/held-item', async (request): Promise<PokemonDto> => {
    const { id } = uuidParams.parse(request.params);
    return toPokemonDto(await removeHeldItem(db, content, currentUserId(request), id, now()));
  });

  /** Améliore l'objet que tient le Pokémon. */
  app.post('/api/pokemon/:id/held-item/upgrade', async (request): Promise<PokemonDto> => {
    const { id } = uuidParams.parse(request.params);
    return toPokemonDto(await upgradePokemonHeldItem(db, content, currentUserId(request), id));
  });
}
