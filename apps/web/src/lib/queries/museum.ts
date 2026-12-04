/**
 * Le Musée : objets exposés, pages remplies, et le dépôt d'un objet.
 */
import { useQuery } from '@tanstack/react-query';
import type { DepositMuseumItemResponse, MuseumResponse } from '@poke/shared';
import { api } from '../api';
import { keys } from './keys';

/** Objets exposés au Musée et pages remplies. */
export const useMuseum = () =>
  useQuery({ queryKey: keys.museum, queryFn: () => api<MuseumResponse>('/api/museum') });

/** Expose un exemplaire d'un objet du sac au Musée (il ne revient jamais). */
export const depositMuseumItem = (itemId: string) =>
  api<DepositMuseumItemResponse>('/api/museum/deposit', { method: 'POST', json: { itemId } });
