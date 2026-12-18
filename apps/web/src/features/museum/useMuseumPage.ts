/**
 * État de l'onglet du Musée, commun à la salle et à la vitrine : pages, page et alcôve affichées,
 * objets exposés, dépôt (confirmé pour le dernier exemplaire), et vue choisie par le joueur.
 */
import { useMemo, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { museumMoneyBonus, museumPages } from '@poke/game-core';
import type { GameContext } from '@poke/game-core';
import {
  depositMuseumItem,
  refreshAfterMuseumDeposit,
  useClaimedRewards,
  useItemQuantities,
  useMuseum,
} from '../../lib/queries';
import { itemName } from '../../lib/labels';
import { readStoredText, writeStoredText } from '../../lib/storage';
import type { SignModel } from './MuseumSign';
import { pageAlcoves } from './roomGeometry';

/** Aucune page remplie. */
const NO_PAGES: ReadonlySet<string> = new Set();

/** Page et alcôve affichées ; changer de page ramène à sa première alcôve. */
function useMuseumPlace(pageCount: number, onMove: () => void) {
  const [place, setPlace] = useState({ page: 0, alcove: 0 });
  // Une page retirée dans l'admin ramène à la dernière.
  const page = Math.max(0, Math.min(place.page, pageCount - 1));
  return {
    page,
    alcove: place.alcove,
    openPage: (index: number) => {
      onMove();
      setPlace({ page: index, alcove: 0 });
    },
    // Les flèches font le tour des pages.
    go: (delta: number) => {
      onMove();
      setPlace({ page: (page + delta + pageCount) % pageCount, alcove: 0 });
    },
    openAlcove: (index: number) => {
      onMove();
      setPlace({ page, alcove: index });
    },
  };
}

/** État de l'onglet : pages, page et alcôve affichées, objets exposés, dépôt (confirmé pour le dernier). */
export function useMuseumPage(ctx: GameContext) {
  const queryClient = useQueryClient();
  const museum = useMuseum();
  const held = useItemQuantities();
  // Objets de chaque page par ordre alphabétique (salle, vitrine et plan).
  const pages = useMemo(
    () =>
      museumPages(ctx)
        .filter((p) => p.itemIds.length > 0)
        .map((p) => ({
          ...p,
          itemIds: [...p.itemIds].sort((a, b) =>
            itemName(ctx, a).localeCompare(itemName(ctx, b), 'fr'),
          ),
        })),
    [ctx],
  );
  // Dernier exemplaire du sac : un premier clic demande confirmation, le second dépose.
  const [confirming, setConfirming] = useState<string | null>(null);
  const place = useMuseumPlace(pages.length, () => setConfirming(null));
  const deposit = useMutation({
    mutationFn: (itemId: string) => depositMuseumItem(itemId),
    onSuccess: (data) => refreshAfterMuseumDeposit(queryClient, data.completedPage !== null),
    onSettled: () => setConfirming(null),
  });

  const page = pages[place.page];
  const alcoves = pageAlcoves(page?.itemIds ?? []);
  const acquired = useClaimedRewards().museumPages ?? NO_PAGES;
  const sign: SignModel = {
    pages,
    pageIndex: place.page,
    alcoves,
    alcoveIndex: Math.min(place.alcove, Math.max(alcoves.length - 1, 0)),
    deposited: new Set(museum.data?.depositedItemIds),
    acquired,
    totalBonus: museumMoneyBonus(ctx, acquired),
    go: place.go,
    openPage: place.openPage,
    openAlcove: place.openAlcove,
  };
  const onDeposit = (itemId: string) => {
    if (held(itemId) === 1 && confirming !== itemId) setConfirming(itemId);
    else deposit.mutate(itemId);
  };

  return {
    ctx,
    museum,
    held,
    page,
    sign,
    deposit,
    confirming,
    cancelConfirm: () => setConfirming(null),
    onDeposit,
  };
}

/** Ce qu'affichent les pièces de l'onglet (salle, vitrine, plaques). */
export type MuseumModel = ReturnType<typeof useMuseumPage>;

/** Vue de l'onglet : la salle dessinée, ou la vitrine (grille de tous les objets de la page). */
export type MuseumView = 'room' | 'showcase';

/** Clé du `localStorage` où la vue choisie est retenue d'une visite à l'autre. */
const VIEW_KEY = 'museum-view';

/** Vue choisie par le joueur (la salle par défaut), retenue dans le navigateur. */
export function useMuseumView() {
  const [view, setView] = useState<MuseumView>(() =>
    readStoredText(VIEW_KEY) === 'showcase' ? 'showcase' : 'room',
  );
  const choose = (next: MuseumView) => {
    writeStoredText(VIEW_KEY, next);
    setView(next);
  };
  return [view, choose] as const;
}
