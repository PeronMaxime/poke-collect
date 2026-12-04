import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import {
  favoritePokemonInputSchema,
  featuredPokemonInputSchema,
  reportPlayerInputSchema,
  trainerSearchQuerySchema,
} from '@poke/shared';
import type {
  FavoritePokemonDto,
  FeaturedPokemonDto,
  TrainerPokedexResponse,
  TrainerProfileResponse,
  TrainerSearchResultDto,
} from '@poke/shared';
import { setFavorite } from '../game/favorite';
import { reportPlayer } from '../game/reports';
import { featuredPokemon } from '../game/stats';
import {
  searchTrainers,
  setFeaturedPokemon,
  trainerPokedex,
  trainerProfile,
} from '../game/trainers';
import { currentUserId } from './deps';
import type { RouteDeps } from './deps';

/**
 * Routes des autres dresseurs : recherche, fiche, Pokédex, signalement (/api/trainers), et choix de son favori
 * et de sa vitrine (/api/trainer-card/…). Chaque route valide sa requête, appelle le module de jeu et
 * répond.
 */

const nameParams = z.object({ name: z.string().trim().min(1).max(16) });

/** Fiches Dresseur des autres joueurs : recherche, fiche, Pokédex ; vitrine de sa propre fiche. */
export async function trainerRoutes(app: FastifyInstance, { db, content, hooks, now }: RouteDeps) {
  app.addHook('preHandler', hooks.requireUser);

  app.get('/api/trainers', async (request): Promise<TrainerSearchResultDto[]> => {
    const { q } = trainerSearchQuerySchema.parse(request.query);
    return searchTrainers(db, q);
  });

  app.get('/api/trainers/:name', async (request): Promise<TrainerProfileResponse> => {
    const { name } = nameParams.parse(request.params);
    return trainerProfile(db, () => content.get(), name, currentUserId(request));
  });

  app.get('/api/trainers/:name/pokedex', async (request): Promise<TrainerPokedexResponse> => {
    const { name } = nameParams.parse(request.params);
    return trainerPokedex(db, name);
  });

  /** Signale ce dresseur à la modération (motif, contexte facultatif). */
  app.post('/api/trainers/:name/report', async (request, reply) => {
    const { name } = nameParams.parse(request.params);
    const input = reportPlayerInputSchema.parse(request.body);
    await reportPlayer(db, currentUserId(request), name, input, now());
    return reply.code(204).send();
  });

  /** Pokémon favori de sa Fiche Dresseur (null : revenir au starter). */
  app.put('/api/trainer-card/favorite', async (request): Promise<FavoritePokemonDto | null> => {
    const { favorite } = favoritePokemonInputSchema.parse(request.body);
    return setFavorite(db, currentUserId(request), favorite);
  });

  /**
   * Pokémon mis en avant sur sa Fiche Dresseur, sans les statistiques : le fond d'ombres du jeu
   * n'a besoin que d'eux (deux lectures, contre une douzaine pour la fiche entière).
   */
  app.get('/api/trainer-card/featured', async (request): Promise<FeaturedPokemonDto[]> =>
    featuredPokemon(db, currentUserId(request)),
  );

  /** Pokémon du PC mis en avant sur sa Fiche Dresseur (remplace la sélection). */
  app.put('/api/trainer-card/featured', async (request): Promise<FeaturedPokemonDto[]> => {
    const { pokemonIds } = featuredPokemonInputSchema.parse(request.body);
    return setFeaturedPokemon(db, currentUserId(request), pokemonIds);
  });
}
