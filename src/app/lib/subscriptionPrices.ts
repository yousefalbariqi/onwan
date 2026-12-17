import { useCallback, useEffect, useState } from 'react';
import { accountCall } from './api';

type PriceQuote = {
  checkoutPrices: { annual: number | null; monthly: number | null };
  checkout: { paymentConfigured: boolean; methods: { id: string }[] };
};

export function useSubscriptionPrices(enabled: boolean) {
  const [quote, setQuote] = useState<PriceQuote | null>(null);
  const [error, setError] = useState('');
  const [attempt, setAttempt] = useState(0);
  const refresh = useCallback(() => setAttempt(value => value + 1), []);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    setQuote(null); setError('');
    accountCall<PriceQuote>('cart.quote').then(result => {
      if (live) setQuote(result);
    }).catch(problem => {
      if (live) setError(problem instanceof Error ? problem.message : 'تعذر تحميل الأسعار.');
    });
    return () => { live = false; };
  }, [enabled, attempt]);
  return { quote, error, refresh };
}

export const priceLabel = (value: number | null | undefined) => value == null ? '—' : value.toLocaleString('en', { maximumFractionDigits: 2 });
