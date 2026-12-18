/**
 * Messages des refus de l'authentification (Better Auth), à part des messages du jeu : l'admin
 * s'en sert sans charger tout le catalogue des erreurs du jeu au démarrage.
 */

/**
 * Refus de l'authentification (Better Auth, en anglais) traduits pour le joueur ; un code non
 * listé garde le message de Better Auth.
 */
const AUTH_ERRORS: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: 'Adresse ou mot de passe incorrect.',
  USER_ALREADY_EXISTS: 'Un compte existe déjà avec cette adresse.',
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: 'Un compte existe déjà avec cette adresse.',
  PASSWORD_TOO_SHORT: 'Mot de passe trop court (8 caractères au moins).',
  EMAIL_NOT_VERIFIED:
    'Adresse pas encore confirmée : ouvre le lien de l’e-mail qui vient de t’être renvoyé.',
  INVALID_CODE: 'Code incorrect ou expiré.',
  INVALID_BACKUP_CODE: 'Code de secours incorrect ou déjà utilisé.',
  INVALID_TWO_FACTOR_COOKIE: 'Délai dépassé : reconnecte-toi avec ton mot de passe.',
  ACCOUNT_TEMPORARILY_LOCKED: 'Trop de codes incorrects : compte bloqué 15 minutes.',
  MISSING_RESPONSE: 'Coche d’abord la vérification anti-robots.',
  VERIFICATION_FAILED: 'La vérification anti-robots a échoué : réessaie.',
};

/** Message d'un refus de Better Auth (`result.error` de `authClient`). */
export function authErrorMessage(error: { code?: string; message?: string; status?: number }) {
  if (error.status === 429) return 'Trop de tentatives : réessaie dans quelques minutes.';
  return (error.code && AUTH_ERRORS[error.code]) || error.message || 'Échec de l’authentification.';
}
