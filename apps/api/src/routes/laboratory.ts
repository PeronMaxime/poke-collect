import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { depositFossilInputSchema } from '@poke/shared';
import type { FossilRevivalDto, LaboratoryResponse, ReviveFossilsResponse } from '@poke/shared';
import {
  activeRevivals,
  cancelFossil,
  depositFossil,
  reviveFossils,
  toFossilRevivalDto,
} from '../game/laboratory';
import { assertTabUnlocked, playerFacilityPlaces, toPokemonDto } from '../game/store';
import { currentUserId } from './deps';
import type { RouteDeps } from './deps';

/**
 * Routes du Laboratoire (/api/laboratory) : déposer un fossile, le reprendre, récupérer les Pokémon
 * restaurés. Chaque route valide sa requête, appelle le module de jeu et répond.
 */

const uuidParams = z.object({ id: z.uuid() });

/** Laboratoire : restauration des fossiles en Pokémon. */
export async function laboratoryRoutes(
  app: FastifyInstance,
  { db, content, hooks, now }: RouteDeps,
) {
  app.addHook('preHandler', hooks.requireUser);

  app.get('/api/laboratory', async (request): Promise<LaboratoryResponse> => {
    const ctx = await content.get();
    const userId = currentUserId(request);
    await hooks.settleAll(userId);
    const [rows, slots] = await Promise.all([
      activeRevivals(db, userId),
      playerFacilityPlaces(db, ctx, userId, 'laboratory'),
    ]);
    return {
      slots,
      serverTime: now().toISOString(),
      revivals: rows.map(toFossilRevivalDto),
    };
  });

  app.post('/api/laboratory', async (request, reply) => {
    const { itemId } = depositFossilInputSchema.parse(request.body);
    await assertTabUnlocked(db, await content.get(), currentUserId(request), 'laboratory');
    const row = await depositFossil(db, content, currentUserId(request), itemId, now());
    return reply.code(201).send(toFossilRevivalDto(row) satisfies FossilRevivalDto);
  });

  app.delete('/api/laboratory/:id', async (request): Promise<FossilRevivalDto> => {
    const { id } = uuidParams.parse(request.params);
    return toFossilRevivalDto(await cancelFossil(db, currentUserId(request), id, now()));
  });

  app.post('/api/laboratory/revive', async (request): Promise<ReviveFossilsResponse> => {
    const { revived, ...newInDex } = await reviveFossils(
      db,
      content,
      currentUserId(request),
      now(),
    );
    return { revived: revived.map((r) => toPokemonDto(r)), ...newInDex };
  });
}
