/**
 * Liens directs vers un onglet de la Boutique selon la monnaie (`#shop/money`, `#shop/battlePoints`),
 * suivis depuis les soldes de l'en-tête : l'argent ouvre le premier onglet (les Balls), les Points
 * Combat l'onglet « Combat ».
 */
import { useEffect, useRef } from 'react';
import type { ShopCurrency } from '@poke/content';

/** Lien vers la Boutique, sur l'onglet des articles payés dans cette monnaie. */
export const shopLink = (currency: ShopCurrency) => `#shop/${currency}`;

function currencyFromHash(): ShopCurrency | null {
  const [tab, currency] = window.location.hash.slice(1).split('/');
  return tab === 'shop' && (currency === 'money' || currency === 'battlePoints') ? currency : null;
}

/**
 * Suit les liens de `shopLink`, à l'arrivée sur la Boutique ou pendant qu'elle est affichée :
 * `onLink` reçoit la monnaie demandée. L'ancre est consommée (l'adresse redevient `#shop`), si
 * bien qu'un second clic sur le même lien rouvre l'onglet.
 */
export function useShopLink(onLink: (currency: ShopCurrency) => void) {
  const latest = useRef(onLink);
  useEffect(() => {
    latest.current = onLink;
  });
  useEffect(() => {
    const consume = () => {
      const currency = currencyFromHash();
      if (!currency) return;
      history.replaceState(null, '', '#shop');
      latest.current(currency);
    };
    consume();
    window.addEventListener('hashchange', consume);
    return () => window.removeEventListener('hashchange', consume);
  }, []);
}
