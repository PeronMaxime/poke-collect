/**
 * Textes des arènes : renommées, enjeux d'un combat, gains et pertes.
 */

/** Une renommée (« 1 016 »). */
export const formatRenown = (renown: number) => renown.toLocaleString('fr-FR');

/** Un gain ou une perte de renommée, signé (« +16 », « −12 »). */
export function formatRenownDelta(delta: number): string {
  if (delta > 0) return `+${formatRenown(delta)}`;
  if (delta < 0) return `−${formatRenown(-delta)}`;
  return '±0';
}

/** Des Points Combat (« 20 PC »). */
export const formatBattlePoints = (points: number) => `${points.toLocaleString('fr-FR')} PC`;

/** Date d'un combat du journal (« mer. 17 déc., 14:05 »). */
export const formatDefenseDate = (iso: string) =>
  new Date(iso).toLocaleString('fr-FR', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
