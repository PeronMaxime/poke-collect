import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { createGameContext } from '@poke/game-core';
import type {
  ClaimExpeditionResponse,
  HatchEggsResponse,
  PokemonDto,
  PublicContentDto,
} from '@poke/shared';
import { api } from '../src/lib/api';
import { HatchReveal } from '../src/features/daycare/HatchReveal';
import { LootReveal } from '../src/features/expeditions/LootReveal';
import { newPlayer, renderGame } from './game';

/** Départ (aperçu, transfert automatique) et retour d'une expédition, récap d'éclosion compris. */
describe('écrans d’expédition', () => {
  beforeAll(async () => {
    await newPlayer();
  });
  afterEach(() => vi.restoreAllMocks());

  it('indique le nombre d’emplacements libres, sans case vide', async () => {
    renderGame('#expeditions');
    expect(await screen.findByText(/^\d+ emplacements? libres?$/)).toBeTruthy();
    expect(screen.getByText(/^Aucune expédition en cours/)).toBeTruthy();
    expect(screen.queryByRole('list', { name: 'Expéditions en cours' })).toBeNull();
  });

  it('cache le nom des Pokémon jamais vus dans l’aperçu du départ', async () => {
    renderGame('#expeditions');
    const [send] = await screen.findAllByRole('button', { name: 'Envoyer une équipe' });
    fireEvent.click(send!);
    const preview = within(await screen.findByLabelText('Aperçu de l’expédition'));
    // Joueur tout neuf : seul Bulbizarre est au Pokédex, tout le reste est en ombre.
    const rows = await preview.findAllByRole('listitem');
    for (const row of rows) {
      const known = within(row).queryByText('Bulbizarre') !== null;
      const image = row.querySelector('img')!;
      expect(within(row).queryByText('???') === null).toBe(known);
      expect(image.className.includes('brightness-0')).toBe(!known);
    }
    expect(preview.getAllByText('???').length).toBeGreaterThan(0);

    // Mêmes Pokémon cachés parmi les espèces à garder du transfert automatique.
    fireEvent.click(preview.getByRole('button', { name: 'Régler' }));
    fireEvent.click(await screen.findByLabelText(/Filtre propre à cette zone/));
    const kept = within(screen.getByText('Espèces à garder').parentElement!);
    const species = kept.getAllByRole('button');
    for (const button of species) expect(button.textContent).toMatch(/^(\?\?\?|Bulbizarre)$/);
    expect(kept.getAllByText('???').length).toBeGreaterThan(0);
  });

  /** Récap de `count` Bulbizarre capturés ou éclos, dont le transfert est simulé. */
  async function renderReveal(kind: 'expedition' | 'eggs', count: number) {
    const ctx = createGameContext(await api<PublicContentDto>('/api/content'));
    const [starter] = await api<PokemonDto[]>('/api/pokemon');
    const captured = Array.from({ length: count }, (_, i) => ({ ...starter!, id: `capture-${i}` }));
    const data = {
      captured,
      expedition: {
        id: 'retour',
        zoneId: ctx.zones[0]!.id,
        questId: null,
        team: [],
        roamerQuestIds: [],
        berries: 0,
        encounterBerries: 0,
        result: {
          encounters: captured.map((p) => ({
            speciesId: p.speciesId,
            formId: p.formId,
            level: 5,
            isShiny: false,
            outcome: 'captured',
            pokemonId: p.id,
          })),
          newSpeciesIds: [],
          loot: [],
          team: [],
          ballsUsed: count,
          berriesUsed: 0,
        },
      },
    } as unknown as ClaimExpeditionResponse;
    const realFetch = globalThis.fetch;
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) =>
      input === '/api/pokemon/transfer'
        ? Response.json({ transferred: 1, gained: [{ lineageId: 1, quantity: 3 }] })
        : realFetch(input, init),
    );
    render(
      <QueryClientProvider client={new QueryClient()}>
        {kind === 'eggs' ? (
          <HatchReveal
            ctx={ctx}
            data={{ hatched: captured, newSpeciesIds: [] } as unknown as HatchEggsResponse}
            onClose={() => {}}
          />
        ) : (
          <LootReveal ctx={ctx} data={data} onClose={() => {}} />
        )}
      </QueryClientProvider>,
    );
  }

  const kinds = ['expedition', 'eggs'] as const;

  it.each(kinds)('« Tout afficher » disparaît une fois tout apparu (%s)', async (kind) => {
    await renderReveal(kind, 2);
    expect(await screen.findByRole('button', { name: 'Tout afficher' })).toBeTruthy();
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Tout afficher' })).toBeNull());
    expect(screen.getAllByRole('button', { name: 'Transférer' })).toHaveLength(2);
  });

  it.each(kinds)('« Tout afficher » ne remontre pas un Pokémon transféré (%s)', async (kind) => {
    // Assez de captures pour que l'apparition dure le temps du test (6 s).
    await renderReveal(kind, 20);
    const [first] = await screen.findAllByRole('button', { name: 'Transférer' });
    fireEvent.click(first!);
    fireEvent.click(await screen.findByRole('button', { name: 'Confirmer' }));
    await screen.findByText(/^Transféré · \+3 Bonbons/);
    fireEvent.click(screen.getByRole('button', { name: 'Tout afficher' }));
    expect(screen.queryByRole('button', { name: 'Tout afficher' })).toBeNull();
    expect(screen.getAllByRole('button', { name: 'Transférer' })).toHaveLength(19);
    expect(screen.queryByText(/^Transféré · /)).toBeNull();
    expect(screen.getAllByText(/Bulbizarre/)).toHaveLength(19);
  });
});
