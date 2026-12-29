import { describe, expect, inject, it } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { totpCode } from '../../api/src/testing/totp';
import { renderGame } from './game';
import { clearSession } from './setup';

/**
 * Entrée dans le jeu : l'accueil d'un visiteur (inscription d'abord, connexion s'il a déjà joué ici) ; un compte administrateur (second facteur activé) donne son code après le
 * mot de passe ; un nom de dresseur réservé est refusé.
 */
describe('écran d’accueil', () => {
  it('nouveau visiteur : inscription ouverte, jeu présenté, et le compte créé entre dans le jeu', async () => {
    clearSession();
    renderGame();
    const user = userEvent.setup();
    const signUp = await screen.findByRole('tab', { name: 'Inscription' });
    expect(signUp.getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('heading', { name: 'Expéditions' })).toBeTruthy();
    // Nombre de Pokémon et régions lus dans le contenu publié.
    expect(await screen.findByText(/^\d+ Pokémon, de Kanto à /)).toBeTruthy();

    const stamp = Math.random().toString(36).slice(2, 10);
    await user.type(screen.getByLabelText('Email'), `accueil-${stamp}@example.com`);
    await user.type(screen.getByLabelText(/^Mot de passe/), 'motdepasse-solide');
    await user.click(screen.getByRole('button', { name: 'Créer mon compte' }));
    expect(await screen.findByLabelText('Nom de dresseur')).toBeTruthy();
  });

  it('appareil où l’on a déjà joué : connexion ouverte', async () => {
    clearSession();
    localStorage.setItem('dexpedition.hasPlayed', '1');
    renderGame();
    const signIn = await screen.findByRole('tab', { name: 'Connexion' });
    expect(signIn.getAttribute('aria-selected')).toBe('true');
  });
});

describe('connexion au jeu', () => {
  it('compte avec second facteur : code demandé, puis choix du nom (réservé refusé)', async () => {
    clearSession();
    const { email, password, totpURI } = inject('admin');
    renderGame();
    const user = userEvent.setup();
    await user.click(await screen.findByRole('tab', { name: 'Connexion' }));
    await user.type(screen.getByLabelText('Email'), email);
    await user.type(screen.getByLabelText('Mot de passe'), password);
    await user.click(screen.getByRole('button', { name: 'Se connecter' }));

    const code = await screen.findByLabelText('Code de l’application d’authentification');
    await user.type(code, totpCode(totpURI));
    await user.click(screen.getByRole('button', { name: 'Valider' }));

    const name = await screen.findByLabelText('Nom de dresseur');
    await user.type(name, 'Admin');
    await user.click(screen.getByRole('button', { name: 'Commencer l’aventure' }));
    expect(await screen.findByText('Ce nom est réservé')).toBeTruthy();
  });
});
