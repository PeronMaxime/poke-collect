import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';
import { newPlayer, renderGame } from './game';

/**
 * Wiki des objets : la liste rangée par rubrique du Sac, puis la fiche d'un objet avec son prix,
 * sa revente et ses sources.
 */
describe('wiki des objets', () => {
  beforeAll(async () => {
    await newPlayer();
  });

  it('liste les objets par rubrique et ouvre la fiche de la Poké Ball', async () => {
    renderGame('#wiki/objets');
    expect(await screen.findByRole('heading', { name: /^Balls/ })).toBeTruthy();

    fireEvent.click(await screen.findByRole('link', { name: /^Poké Ball/ }));
    expect(await screen.findByRole('heading', { name: 'Poké Ball', level: 2 })).toBeTruthy();
    expect(screen.getByText('Achat en boutique')).toBeTruthy();
    expect(screen.getByText('Revente à la boutique')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Obtention' })).toBeTruthy();
    expect(screen.getByText(/Donné à chaque nouveau dresseur : 20/)).toBeTruthy();
  });

  it('filtre les objets qui peuvent être tenus', async () => {
    renderGame('#wiki/objets');
    fireEvent.click(await screen.findByRole('checkbox', { name: 'Peut être tenu' }));
    expect(screen.queryByRole('link', { name: /^Poké Ball/ })).toBeNull();
    expect(screen.getAllByText(/Peut être tenu|Tenu en pension/).length).toBeGreaterThan(1);
  });
});
