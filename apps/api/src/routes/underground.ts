import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { startDigInputSchema } from '@poke/shared';
import type {
  ClaimDigsResponse,
  RecallDigResponse,
  UndergroundDigDto,
  UndergroundResponse,
} from '@poke/shared';
import {
  activeDig,
  claimDigs,
  openUndergroundTiers,
  recallDig,
  startDig,
  toUndergroundDigDto,
} from '../game/underground';
import { currentUserId } from './deps';
import type { RouteDeps } from './deps';

/**
 * Routes des souterrains (/api/underground) : envoyer des Pokémon creuser, les rappeler, réclamer
 * les fouilles terminées. Chaque route valide sa requête, appelle le module de jeu et répond.
 */

const uuidParams = z.object({ id: z.uuid() });

/** Souterrains : fouilles des Pokémon Sol. */
export async function undergroundRoutes(
  app: FastifyInstance,
  { db, content, hooks, now }: RouteDeps,
) {
  app.addHook('preHandler', hooks.requireUser);

  app.get('/api/underground', async (request): Promise<UndergroundResponse> => {
    const ctx = await content.get();
    const userId = currentUserId(request);
    const [row, tierIds] = await Promise.all([
      activeDig(db, userId),
      openUndergroundTiers(db, ctx, userId),
    ]);
    return {
      openTierIds: tierIds,
      serverTime: now().toISOString(),
      dig: row && toUndergroundDigDto(row),
    };
  });

  app.post('/api/underground', async (request, reply) => {
    const input = startDigInputSchema.parse(request.body);
    const row = await startDig(db, content, currentUserId(request), input, now());
    return reply.code(201).send(toUndergroundDigDto(row) satisfies UndergroundDigDto);
  });

  app.delete('/api/underground/:id', async (request): Promise<RecallDigResponse> => {
    const { id } = uuidParams.parse(request.params);
    return recallDig(db, content, currentUserId(request), id, now());
  });

  app.post('/api/underground/claim', async (request): Promise<ClaimDigsResponse> => {
    return claimDigs(db, content, currentUserId(request), now());
  });
}
