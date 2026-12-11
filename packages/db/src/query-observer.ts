import { PglitePreparedQuery } from 'drizzle-orm/pglite';
import { PostgresJsPreparedQuery } from 'drizzle-orm/postgres-js';

/**
 * Chronométrage des requêtes SQL, pour la supervision de l'API (`apps/api/src/query-profile.ts`).
 *
 * Drizzle ne signale pas la durée d'une requête (son `logger` est appelé avant l'envoi) : on
 * enveloppe donc l'exécution des requêtes préparées de ses deux pilotes (PGlite et postgres-js),
 * par où passent toutes les requêtes, `db.execute` compris. Le début et la fin des transactions
 * (`BEGIN`, `COMMIT`) n'y passent pas et ne sont pas comptés.
 */

/** Reçoit le texte d'une requête (paramètres `$1`… sans leurs valeurs) et sa durée en ms. */
export type QueryObserver = (sql: string, ms: number) => void;

let observer: QueryObserver | null = null;
let installed = false;

type Timed = (this: { queryString: string }, ...args: unknown[]) => Promise<unknown>;

/**
 * Branche `fn` sur toutes les requêtes du processus (`null` : plus d'observateur). Un seul
 * observateur à la fois ; les pilotes ne sont enveloppés qu'une fois. La durée va de l'appel à la
 * réponse : elle comprend l'attente d'une connexion libre et d'un verrou.
 */
export function observeQueries(fn: QueryObserver | null): void {
  observer = fn;
  if (installed) return;
  installed = true;
  for (const proto of [PglitePreparedQuery.prototype, PostgresJsPreparedQuery.prototype]) {
    const methods = proto as unknown as Record<'execute' | 'all', Timed>;
    for (const name of ['execute', 'all'] as const) {
      const original = methods[name];
      methods[name] = function (this: { queryString: string }, ...args: unknown[]) {
        const current = observer;
        if (!current) return original.apply(this, args);
        const start = performance.now();
        return original
          .apply(this, args)
          .finally(() => current(this.queryString, performance.now() - start));
      };
    }
  }
}
