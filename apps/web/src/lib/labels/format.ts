/**
 * Mise en forme des durées, des comptes à rebours, de l'argent, des probabilités et des phrases.
 */

/** « 45 min », « 1 h 30 » ; les durées raccourcies par un talent ont des secondes (« 1 min 48 s »). */
export function formatDuration(minutes: number): string {
  const total = Math.round(minutes * 60);
  const s = total % 60;
  const whole = (total - s) / 60;
  if (s) {
    const h = Math.floor(whole / 60);
    const m = whole % 60;
    return [h && `${h} h`, m && `${m} min`, `${s} s`].filter(Boolean).join(' ');
  }
  if (whole < 60) return `${whole} min`;
  const h = Math.floor(whole / 60);
  const m = whole % 60;
  return m ? `${h} h ${m}` : `${h} h`;
}

/** Compte à rebours « 1:05:09 » ou « 5:09 » ; 0 au plus bas. */
export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

/** « 1 500 ₽ ». */
export function formatMoney(amount: number): string {
  return `${amount.toLocaleString('fr-FR')} ₽`;
}

/** Jetons du casino : « 1 jeton », « 10 000 jetons ». */
export function formatCoins(amount: number): string {
  return `${amount.toLocaleString('fr-FR')} jeton${Math.abs(amount) > 1 ? 's' : ''}`;
}

/** Probabilité (0-1) en pourcentage français : une décimale, deux sous 1 % (« 0,25 % »). */
export const formatPercent = (p: number) =>
  `${(p * 100).toLocaleString('fr-FR', { maximumFractionDigits: p < 0.01 ? 2 : 1 })} %`;

/** Première lettre en majuscule. */
export const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Première lettre en minuscule, pour glisser un libellé au milieu d'une phrase. */
export const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
