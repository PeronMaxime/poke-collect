/**
 * Le casino : jetons du joueur, jetons de bienvenue, achat de jetons, parties de machine à sous
 * et échange de lots.
 */
import { useQuery } from '@tanstack/react-query';
import type {
  BuyCoinsResponse,
  CasinoResponse,
  ClaimPrizeResponse,
  SpinResponse,
} from '@poke/shared';
import { api } from '../api';
import { keys } from './keys';

/** Jetons et argent du joueur, jetons de bienvenue à récupérer. */
export const useCasino = () =>
  useQuery({ queryKey: keys.casino, queryFn: () => api<CasinoResponse>('/api/casino') });

/** Récupère les jetons de bienvenue (une seule fois). */
export const claimWelcomeCoins = () =>
  api<CasinoResponse>('/api/casino/welcome', { method: 'POST' });

/** Achète des jetons avec des Poké Dollars. */
export const buyCasinoCoins = (quantity: number) =>
  api<BuyCoinsResponse>('/api/casino/coins', { method: 'POST', json: { quantity } });

/** Une partie de machine à sous, tirée par le serveur. */
export const spinSlotMachine = (bet: number) =>
  api<SpinResponse>('/api/casino/spin', { method: 'POST', json: { bet } });

/** Échange un lot contre des jetons. */
export const claimCasinoPrize = (prizeId: string) =>
  api<ClaimPrizeResponse>('/api/casino/prizes', { method: 'POST', json: { prizeId } });
