import type { FastifyInstance } from 'fastify';
import { buyCoinsInputSchema, claimPrizeInputSchema, spinInputSchema } from '@poke/shared';
import type {
  BuyCoinsResponse,
  CasinoResponse,
  ClaimPrizeResponse,
  SpinResponse,
} from '@poke/shared';
import { buyCoins, casinoState, claimPrize, claimWelcomeCoins, spin } from '../game/casino';
import { currentUserId } from './deps';
import type { RouteDeps } from './deps';

/**
 * Routes du casino (/api/casino) : jetons, jetons de bienvenue, achat de jetons,
 * parties de machine à sous et échange de lots. Toutes exigent l'onglet débloqué (vérifié par le
 * module de jeu) ; chacune valide sa requête, appelle le module de jeu et répond.
 */

/** Casino : jetons, machine à sous et lots. */
export async function casinoRoutes(app: FastifyInstance, { db, content, hooks, now }: RouteDeps) {
  app.addHook('preHandler', hooks.requireUser);

  app.get('/api/casino', (request): Promise<CasinoResponse> =>
    casinoState(db, content, currentUserId(request)),
  );

  app.post('/api/casino/welcome', (request): Promise<CasinoResponse> =>
    claimWelcomeCoins(db, content, currentUserId(request), now()),
  );

  app.post('/api/casino/coins', (request): Promise<BuyCoinsResponse> => {
    const { quantity } = buyCoinsInputSchema.parse(request.body);
    return buyCoins(db, content, currentUserId(request), quantity);
  });

  app.post('/api/casino/spin', (request): Promise<SpinResponse> => {
    const { bet } = spinInputSchema.parse(request.body);
    return spin(db, content, currentUserId(request), bet);
  });

  app.post('/api/casino/prizes', (request): Promise<ClaimPrizeResponse> => {
    const { prizeId } = claimPrizeInputSchema.parse(request.body);
    return claimPrize(db, content, currentUserId(request), prizeId, now());
  });
}
