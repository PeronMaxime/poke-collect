import { AsyncLocalStorage } from 'node:async_hooks';
import type { FastifyInstance, FastifyRequest } from 'fastify';
import { observeQueries } from '@poke/db';

/**
 * Requêtes SQL de chaque requête HTTP : nombre, temps passé en base et requête la plus lente, pour
 * dire où passe le temps d'une requête lente (page « Santé de l'API » de l'admin, journaux).
 *
 * Les requêtes SQL sont rattachées à la requête HTTP qui les a lancées par `AsyncLocalStorage`.
 * Celles d'un rattrapage partagé (`PlayerSettler`) comptent pour la requête qui l'a lancé.
 */

/** Requêtes SQL d'une requête HTTP. */
export interface QueryProfile {
  queries: number;
  /**
   * Somme des durées, attente d'une connexion ou d'un verrou comprise. Des requêtes lancées en
   * parallèle (`Promise.all`) s'additionnent : le total peut dépasser la durée de la requête HTTP.
   */
  dbMs: number;
  /** Texte de la plus lente (paramètres `$1`… sans leurs valeurs : rien de personnel). */
  slowestSql: string | null;
  slowestMs: number;
}

const current = new AsyncLocalStorage<QueryProfile>();
const profiles = new WeakMap<FastifyRequest, QueryProfile>();

/** Ouvre un profil pour chaque requête HTTP et y compte les requêtes SQL qu'elle lance. */
export function registerQueryProfiling(app: FastifyInstance): void {
  observeQueries((sql, ms) => {
    const profile = current.getStore();
    if (!profile) return;
    profile.queries += 1;
    profile.dbMs += ms;
    if (ms > profile.slowestMs) {
      profile.slowestMs = ms;
      profile.slowestSql = sql;
    }
  });
  app.addHook('onRequest', (request, _reply, done) => {
    const profile: QueryProfile = { queries: 0, dbMs: 0, slowestSql: null, slowestMs: 0 };
    profiles.set(request, profile);
    current.run(profile, done);
  });
}

/** Profil de la requête HTTP (absent si elle a échoué avant le premier crochet). */
export function queryProfile(request: FastifyRequest): QueryProfile | undefined {
  return profiles.get(request);
}
