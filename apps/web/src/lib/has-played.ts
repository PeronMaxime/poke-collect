/**
 * Retient qu'on a déjà joué sur cet appareil : l'écran d'accueil propose alors la connexion au
 * lieu de l'inscription.
 */
import { readStoredText, writeStoredText } from './storage';

const KEY = 'dexpedition.hasPlayed';

/** Vrai si un dresseur a déjà ouvert le jeu dans ce navigateur. */
export const hasPlayedHere = () => readStoredText(KEY) !== null;

/** À appeler quand un dresseur entre dans le jeu. */
export const rememberPlayedHere = () => writeStoredText(KEY, '1');
