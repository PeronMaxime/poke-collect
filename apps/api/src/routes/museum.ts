import type { FastifyInstance } from 'fastify';
import { depositMuseumItemInputSchema } from '@poke/shared';
import type { DepositMuseumItemResponse, MuseumResponse } from '@poke/shared';
import { depositMuseumItem, museumState } from '../game/museum';
import { assertTabUnlocked } from '../game/store';
import { currentUserId } from './deps';
import type { RouteDeps } from './deps';

/**
 * Routes du Musée (/api/museum) : objets exposés et pages remplies, dépôt d'un objet. Chaque route
 * valide sa requête, appelle le module de jeu et répond.
 */

/** Musée : un exemplaire de chaque objet, exposé pour toujours. */
export async function museumRoutes(app: FastifyInstance, { db, content, hooks, now }: RouteDeps) {
  app.addHook('preHandler', hooks.requireUser);

  app.get('/api/museum', async (request): Promise<MuseumResponse> =>
    museumState(db, currentUserId(request)),
  );

  app.post('/api/museum/deposit', async (request): Promise<DepositMuseumItemResponse> => {
    const { itemId } = depositMuseumItemInputSchema.parse(request.body);
    const userId = currentUserId(request);
    await assertTabUnlocked(db, await content.get(), userId, 'museum');
    return depositMuseumItem(db, content, userId, itemId, now());
  });
}
