import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import {
  combatItemInputSchema,
  saveArenaInputSchema,
  startArenaBattleInputSchema,
  switchDungeonInputSchema,
} from '@poke/shared';
import type {
  ArenaBattleDto,
  ArenaJournalResponse,
  ArenaListResponse,
  ArenasResponse,
  ClaimArenaBattleResponse,
  MyArenaDto,
} from '@poke/shared';
import {
  arenaBattleDto,
  arenaJournal,
  arenaList,
  arenaRatings,
  arenasState,
  claimArenaBattle,
  fleeArenaBattle,
  markArenaJournalSeen,
  markArenaResultSeen,
  saveArena,
  startArenaBattle,
  switchArenaMember,
  toMyArenaDto,
  useArenaItem,
} from '../game/arenas';
import { currentUserId } from './deps';
import type { RouteDeps } from './deps';

/**
 * Routes des arènes des joueurs (/api/arenas) : son arène, les arènes à défier, le journal des
 * défenses, et le combat d'arène (lancer, ordres, fuite, réclamation). Chaque route valide sa
 * requête, appelle le module de jeu et répond.
 */

const uuidParams = z.object({ id: z.uuid() });

/** Arènes : état, équipe de son arène, liste, journal, combats. */
export async function arenaRoutes(app: FastifyInstance, { db, content, hooks, now }: RouteDeps) {
  app.addHook('preHandler', hooks.requireUser);

  app.get('/api/arenas', async (request): Promise<ArenasResponse> =>
    arenasState(db, content, currentUserId(request), now()),
  );

  /** Équipe de son arène et ouverture aux défis. */
  app.put('/api/arenas/mine', async (request): Promise<MyArenaDto> => {
    const input = saveArenaInputSchema.parse(request.body);
    const userId = currentUserId(request);
    // Un combat terminé pendant l'absence du joueur libère ses Pokémon.
    await hooks.settleAll(userId);
    return toMyArenaDto(db, await saveArena(db, content, userId, input, now()));
  });

  app.get('/api/arenas/list', async (request): Promise<ArenaListResponse> =>
    arenaList(db, content, currentUserId(request), now()),
  );

  app.get('/api/arenas/journal', async (request): Promise<ArenaJournalResponse> => ({
    defenses: await arenaJournal(db, currentUserId(request)),
  }));

  app.post('/api/arenas/journal/seen', async (request, reply) => {
    await markArenaJournalSeen(db, currentUserId(request), now());
    return reply.code(204).send();
  });

  /** Défie l'arène `:id` (celle d'un autre joueur). */
  app.post('/api/arenas/:id/battles', async (request, reply) => {
    const { id } = uuidParams.parse(request.params);
    const input = startArenaBattleInputSchema.parse(request.body);
    const userId = currentUserId(request);
    await hooks.settleAll(userId);
    const row = await startArenaBattle(db, content, userId, id, input, now());
    hooks.invalidateSettle(userId);
    return reply.code(201).send(await arenaBattleDto(db, row));
  });

  app.post('/api/arenas/battles/:id/switch', async (request): Promise<ArenaBattleDto> => {
    const { id } = uuidParams.parse(request.params);
    const input = switchDungeonInputSchema.parse(request.body);
    const row = await switchArenaMember(db, currentUserId(request), id, input, now());
    return arenaBattleDto(db, row);
  });

  app.post('/api/arenas/battles/:id/item', async (request): Promise<ArenaBattleDto> => {
    const { id } = uuidParams.parse(request.params);
    const input = combatItemInputSchema.parse(request.body);
    const row = await useArenaItem(db, content, currentUserId(request), id, input, now());
    return arenaBattleDto(db, row);
  });

  /** Fuite (comptée comme une défaite), puis réclamation. */
  app.post('/api/arenas/battles/:id/flee', async (request): Promise<ClaimArenaBattleResponse> => {
    const { id } = uuidParams.parse(request.params);
    const userId = currentUserId(request);
    await fleeArenaBattle(db, userId, id, now());
    return claimed(userId, id);
  });

  app.post('/api/arenas/battles/:id/claim', async (request): Promise<ClaimArenaBattleResponse> => {
    const { id } = uuidParams.parse(request.params);
    return claimed(currentUserId(request), id);
  });

  app.post('/api/arenas/battles/:id/seen', async (request, reply) => {
    const { id } = uuidParams.parse(request.params);
    await markArenaResultSeen(db, currentUserId(request), id, now());
    return reply.code(204).send();
  });

  /** Réclame un combat et renvoie aussi les renommées à jour. */
  async function claimed(userId: string, id: string): Promise<ClaimArenaBattleResponse> {
    const row = await claimArenaBattle(db, content, userId, id, now());
    const ctx = await content.get();
    return {
      battle: await arenaBattleDto(db, row),
      ratings: await arenaRatings(db, ctx, userId),
    };
  }
}
