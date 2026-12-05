"use client";

import { useEffect, useState } from "react";
import type { CartItem } from "@/lib/types";
import { requestCartItemQuote, type PriceQuote } from "@/lib/pricing";

interface CartPricing {
  quotes: Record<string, PriceQuote>;
  errors: Record<string, string>;
  loading: boolean;
  complete: boolean;
}

export function useCartPricing(items: CartItem[]): CartPricing {
  const [quotes, setQuotes] = useState<Record<string, PriceQuote>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(items.length > 0);

  useEffect(() => {
    let cancelled = false;
    setQuotes({});
    setErrors({});
    setLoading(items.length > 0);

    Promise.all(
      items.map(async (item) => {
        try {
          return { id: item.id, quote: await requestCartItemQuote(item) };
        } catch (error) {
          return {
            id: item.id,
            error: error instanceof Error ? error.message : "Unable to calculate this item.",
          };
        }
      })
    ).then((results) => {
      if (cancelled) return;
      const nextQuotes: Record<string, PriceQuote> = {};
      const nextErrors: Record<string, string> = {};
      for (const result of results) {
        if (result.quote) nextQuotes[result.id] = result.quote;
        else nextErrors[result.id] = result.error ?? "Unable to calculate this item.";
      }
      setQuotes(nextQuotes);
      setErrors(nextErrors);
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [items]);

  return {
    quotes,
    errors,
    loading,
    complete:
      items.length > 0 &&
      !loading &&
      items.every((item) => Boolean(quotes[item.id]) && !errors[item.id]),
  };
}
