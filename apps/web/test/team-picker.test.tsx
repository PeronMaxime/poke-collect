import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import type { GameContent } from '@poke/content';
import type { PokemonDto, StartExpeditionInput } from '@poke/shared';
import { api } from '../src/lib/api';
import {
  storeZoneSettings,
  storedZoneSettings,
} from '../src/features/expeditions/launch/zoneSettings';
import { newPlayer, renderGame } from './game';

/**
 * Choix d'une équipe (`TeamPicker`), commun aux expéditions, combats, donjons et légendaires :
 * depuis le départ d'une expédition, le starter s'ajoute, se retire, revient par la sélection
 * automatique, puis l'équipe validée part.
 */
describe('choix de l’équipe', () => {
  beforeAll(async () => {
    await newPlayer();
  });
  afterEach(() => vi.restoreAllMocks());

  it('laisse au Centre un Pokémon en soins de l’équipe préparée', async () => {
    const [starter] = await api<PokemonDto[]>('/api/pokemon');
    const { zones } = await api<GameContent>('/api/content');
    // Second Pokémon de l'équipe préparée, en soins : ajouté à la réponse de l'API.
    const healing: PokemonDto = {
      ...starter!,
      id: crypto.randomUUID(),
      healUntil: new Date(Date.now() + 30 * 60_000).toISOString(),
      healSlot: 0,
    };
    const team = [healing.id, starter!.id];
    for (const zone of zones) storeZoneSettings(zone.id, { team });
    const sent: StartExpeditionInput[] = [];
    const realFetch = globalThis.fetch;
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
      if (input === '/api/pokemon') return Response.json([starter, healing]);
      if (input === '/api/expeditions' && init?.method === 'POST') {
        // Départ retenu, pas lancé : le starter reste libre pour le test suivant.
        sent.push(JSON.parse(init.body as string) as StartExpeditionInput);
        return Response.json({ error: 'NO_FREE_SLOT' }, { status: 409 });
      }
      return realFetch(input, init);
    });

    renderGame('#expeditions');
    const [send] = await screen.findAllByRole('button', { name: 'Envoyer une équipe' });
    fireEvent.click(send!);
    const go = await screen.findByRole('button', { name: 'Partir' });
    await waitFor(() => expect(go).toHaveProperty('disabled', false));
    fireEvent.click(go);
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]!.team).toEqual([starter!.id]);
    // L'équipe préparée n'est pas perdue : il la rejoindra une fois soigné.
    expect(storedZoneSettings(sent[0]!.zoneId).team).toEqual(team);
  });

  it('choisit le starter, puis lance l’expédition', async () => {
    renderGame('#expeditions');
    const [send] = await screen.findAllByRole('button', { name: 'Envoyer une équipe' });
    fireEvent.click(send!);
    const [pick] = await screen.findAllByRole('button', {
      name: /Choisir l’équipe|Ajouter un Pokémon/,
    });
    fireEvent.click(pick!);

    // La boîte : le starter s'ajoute d'un clic, et se retire de même.
    const [add] = await screen.findAllByTitle(/^Ajouter Bulbizarre/);
    fireEvent.click(add!);
    const [chosen] = await screen.findAllByTitle(/^Retirer Bulbizarre/);
    expect(chosen!.getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(chosen!);
    await screen.findAllByTitle(/^Ajouter Bulbizarre/);

    // « Vider » n'a rien à vider ; la sélection automatique remet le starter.
    const bar = within(screen.getByRole('button', { name: 'Valider' }).parentElement!);
    expect(bar.getByRole('button', { name: 'Vider' })).toHaveProperty('disabled', true);
    fireEvent.click(bar.getByRole('button', { name: '⚡ Auto' }));
    await screen.findAllByTitle(/^Retirer Bulbizarre/);
    expect(screen.getAllByText('Équipe prête').length).toBeGreaterThan(0);
    fireEvent.click(screen.getByRole('button', { name: 'Valider' }));
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Valider' })).toBeNull());

    // L'équipe validée part : l'emplacement d'expédition est occupé.
    const go = await screen.findByRole('button', { name: 'Partir' });
    await waitFor(() => expect(go).toHaveProperty('disabled', false));
    fireEvent.click(go);
    await waitFor(() => expect(screen.queryByRole('button', { name: 'Partir' })).toBeNull());
    expect(screen.queryByText(/quelque chose a planté/)).toBeNull();
  });
});
