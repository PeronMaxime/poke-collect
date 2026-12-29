import Fastify, { LogController } from 'fastify';
import cors from '@fastify/cors';
import { sql } from 'drizzle-orm';
import { ZodError } from 'zod';
import type { Db } from '@poke/db';
import { createAuth } from './auth';
import { ContentCache } from './content-cache';
import type { Env } from './env';
import type { Mailer } from './mail';
import { worldSummary } from '@poke/game-core';
import type { AuthConfigDto, ErrorCode } from '@poke/shared';
import { GameError } from './game/errors';
import { AccountStatusCache } from './game/moderation';
import { PlayerSettler } from './game/settle';
import { pgErrorCode } from './game/tx';
import { webPushSender } from './game/push';
import type { PushSender } from './game/push';
import { authRoutes } from './plugins/auth-routes';
import { sessionHooks } from './plugins/session';
import { betaProfileRoutes, leaveGuildsBeforeAccountDeletion } from './beta-profiles';
import { Monitoring, registerMonitoring, routeLabel } from './monitoring';
import { registerRateLimits } from './rate-limit';
import type { RouteDeps } from './routes/deps';
import { adminRoutes } from './routes/admin';
import { battleRoutes } from './routes/battles';
import { arenaRoutes } from './routes/arenas';
import { legendaryRoutes } from './routes/legendary';
import { dungeonRoutes } from './routes/dungeons';
import { breedingRoutes } from './routes/breeding';
import { centerRoutes } from './routes/center';
import { gameRoutes } from './routes/game';
import { leaderboardRoutes } from './routes/leaderboard';
import { tagRoutes } from './routes/tags';
import { teamRoutes } from './routes/teams';
import { trainerRoutes } from './routes/trainers';
import { farmRoutes } from './routes/farm';
import { laboratoryRoutes } from './routes/laboratory';
import { museumRoutes } from './routes/museum';
import { casinoRoutes } from './routes/casino';
import { undergroundRoutes } from './routes/underground';
import { assistantRoutes } from './routes/assistants';
import { playerRoutes } from './routes/player';
import { progressionRoutes } from './routes/progression';
import { heldItemRoutes } from './routes/held-items';
import { pushRoutes } from './routes/push';
import { shopRoutes } from './routes/shop';
import { guildRoutes } from './routes/guilds';
import { spriteRoutes } from './routes/sprites';

/**
 * L'application Fastify, sans écoute ni tâches de fond : c'est ce que les tests lancent sur une
 * base en mémoire, et ce que `server.ts` met en ligne.
 */

/**
 * Ce dont `buildApp` a besoin ; tout sauf la base et la configuration est facultatif (les tests y
 * injectent leur horloge et leurs faux expéditeurs).
 */
export interface AppOptions {
  db: Db;
  env: Env;
  logger?: boolean;
  /** Horloge injectable (tests : faire avancer le temps sans attendre). */
  now?: () => Date;
  /** Envoi des notifications push (tests : faux expéditeur) ; par défaut, Web Push. */
  pushSender?: PushSender;
  /** Envoi des e-mails ; absent : pas de réinitialisation du mot de passe. */
  mailer?: Mailer | null;
  /** Appelé après chaque publication de contenu (développement : écrire l'instantané). */
  onContentPublished?: () => Promise<void>;
}

/**
 * Erreurs Postgres traduites pour le jeu : doublon d'index unique (deux demandes simultanées),
 * interblocage ou délai dépassé (le jeu réessaie seul ses lectures), et garde-fou `CHECK` de la
 * base (argent ou quantité sous zéro) : un défaut du code, refusé proprement mais signalé
 * (`alert`) dans la Santé de l'API.
 */
function pgErrorResponse(
  code: string | undefined,
): { status: number; error: ErrorCode; retryAfter?: number; alert?: boolean } | null {
  switch (code) {
    case '23505': // unique_violation
      return { status: 409, error: 'CONFLICT' };
    case '23514': // check_violation
      return { status: 409, error: 'INVALID_STATE', alert: true };
    case '40P01': // deadlock_detected
    case '40001': // serialization_failure
    case '57014': // query_canceled (statement_timeout)
    case '55P03': // lock_not_available (lock_timeout)
    case '25P03': // idle_in_transaction_session_timeout
      return { status: 503, error: 'BUSY', retryAfter: 1 };
    default:
      return null;
  }
}

/**
 * Assemble l'application Fastify : supervision, authentification, limites de requêtes, traduction
 * des erreurs, puis tous les groupes de routes. Ne lance ni l'écoute ni les tâches de fond (voir
 * `server.ts`).
 */
export async function buildApp({
  db,
  env,
  logger = false,
  now = () => new Date(),
  pushSender,
  mailer = null,
  onContentPublished,
}: AppOptions) {
  // Plus de ligne par requête réussie : les journaux ne gardent que les requêtes lentes, les refus
  // 429 et les erreurs (voir `registerMonitoring`), donc bien plus longtemps.
  const app = Fastify({
    logger,
    logController: new LogController({ disableRequestLogging: true }),
    trustProxy: env.trustProxy,
  });
  // Toutes les routes déclarées (méthode, motif), relevées avant leur enregistrement : le test de
  // sécurité (`test/platform/route-security.test.ts`) les appelle toutes sans session.
  const routes: { method: string; url: string }[] = [];
  app.addHook('onRoute', (route) => {
    for (const method of [route.method].flat()) {
      if (method !== 'HEAD') routes.push({ method, url: route.url });
    }
  });
  const monitoring = new Monitoring();
  registerMonitoring(app, monitoring);
  // État des comptes (supprimé, suspendu), vérifié à chaque requête de jeu.
  const accounts = new AccountStatusCache(db, now);
  const auth = createAuth(db, env, mailer, {
    beforeDelete: (userId) => leaveGuildsBeforeAccountDeletion(db, userId, now()),
    deleted: (userId) => accounts.invalidate(userId),
  });
  const content = new ContentCache(db);
  // Combats terminés, places fermées et Balls des expéditions en cours sont rattrapés avant les
  // requêtes du joueur (jeu fermé entre-temps compris), sans toucher la base s'il n'y a rien à faire.
  const hooks = sessionHooks(auth, db, now, accounts, new PlayerSettler(db, content, now));
  const push = env.vapid ? (pushSender ?? webPushSender(env.vapid)) : null;

  app.decorateRequest('user', null);
  await app.register(cors, { origin: env.trustedOrigins, credentials: true });
  // Garde-fous contre les abus : une limite par joueur (cookie de session), un budget propre à
  // chaque lecture lourde, un budget d'écritures et une limite, plus large, par adresse IP.
  // L'authentification a en plus ses propres limites (Better Auth).
  await registerRateLimits(app, {
    perPlayer: env.rateLimitPerMinute,
    perIp: env.rateLimitPerIpPerMinute,
    heavyPerMinute: env.rateLimitHeavyPerMinute,
    writesPerMinute: env.rateLimitWritesPerMinute,
  });

  app.setErrorHandler((err, request, reply) => {
    if (err instanceof ZodError) {
      return reply.code(400).send({ error: 'VALIDATION', issues: err.issues });
    }
    if (err instanceof GameError) {
      return reply.code(err.status).send({ error: err.code, ...err.details });
    }
    const route = routeLabel(request.method, request.routeOptions.url);
    const pg = pgErrorResponse(pgErrorCode(err));
    if (pg) {
      app.log.warn({ err, code: pgErrorCode(err) }, 'Erreur SQL traduite');
      // Les 503 « occupé » comptent dans les erreurs 5xx, et un garde-fou de la base est un défaut
      // du code : leur détail est gardé pour l'admin.
      if (pg.status >= 500 || pg.alert) {
        monitoring.recordError(route, pg.status, err, pgErrorCode(err) ?? null);
      }
      if (pg.retryAfter) void reply.header('retry-after', pg.retryAfter);
      return reply.code(pg.status).send({ error: pg.error });
    }
    app.log.error(err);
    const status = (err as { statusCode?: number }).statusCode ?? 500;
    if (status >= 500) monitoring.recordError(route, status, err);
    // Une erreur 500 ne renvoie rien d'interne au joueur (requête SQL, paramètres…) : journaux seuls.
    if (status >= 500) return reply.code(status).send({ error: 'INTERNAL' });
    return reply.code(status).send({ error: 'REQUEST', message: (err as Error).message });
  });

  /** Supervision : l'API répond et la base est joignable. */
  app.get('/api/health', { config: { rateLimit: false } }, async (_request, reply) => {
    try {
      await db.execute(sql`select 1`);
      return { ok: true };
    } catch (err) {
      app.log.error(err, 'Santé : base injoignable');
      return reply.code(503).send({ ok: false });
    }
  });
  /** Écran de connexion : ce qu'il propose (fournisseurs, e-mails, captcha) et le monde du jeu. */
  app.get('/api/config', async (): Promise<AuthConfigDto> => ({
    oauthProviders: [env.google && 'google', env.discord && 'discord'].filter(
      (p): p is string => typeof p === 'string',
    ),
    passwordReset: mailer !== null,
    emailVerification: env.emailVerification && mailer !== null,
    captchaSiteKey: env.captcha?.siteKey ?? null,
    // Se connecter doit rester possible même si le contenu ne se lit pas.
    world: await content.get().then(worldSummary, () => null),
  }));
  await app.register(spriteRoutes);
  await app.register(authRoutes, { auth });
  const deps: RouteDeps = { db, content, hooks, now };
  await app.register(playerRoutes, deps);
  await app.register(betaProfileRoutes, {
    ...deps,
    secureCookie: env.authUrl.startsWith('https:'),
  });
  await app.register(gameRoutes, deps);
  await app.register(tagRoutes, deps);
  await app.register(teamRoutes, deps);
  await app.register(breedingRoutes, deps);
  await app.register(laboratoryRoutes, deps);
  await app.register(museumRoutes, deps);
  await app.register(casinoRoutes, deps);
  await app.register(centerRoutes, deps);
  await app.register(farmRoutes, deps);
  await app.register(undergroundRoutes, deps);
  await app.register(assistantRoutes, deps);
  await app.register(battleRoutes, deps);
  await app.register(arenaRoutes, deps);
  await app.register(legendaryRoutes, deps);
  await app.register(dungeonRoutes, deps);
  await app.register(shopRoutes, deps);
  await app.register(guildRoutes, deps);
  await app.register(progressionRoutes, deps);
  await app.register(heldItemRoutes, deps);
  await app.register(leaderboardRoutes, deps);
  await app.register(trainerRoutes, deps);
  await app.register(pushRoutes, {
    ...deps,
    publicKey: env.vapid?.publicKey ?? null,
    send: push,
  });
  await app.register(adminRoutes, { ...deps, onContentPublished, monitoring, accounts });
  return { app, auth, content, push, monitoring, routes };
}
