"use client";

import { useEffect, useState } from "react";
import type { CartItem } from "@/lib/types";
import {
  requestCartQuote,
  type CartQuoteSummary,
  type PriceQuote,
} from "@/lib/pricing";

interface CartPricing {
  quotes: Record<string, PriceQuote>;
  errors: Record<string, string>;
  summary: CartQuoteSummary | null;
  loading: boolean;
  complete: boolean;
}

export function useCartPricing(items: CartItem[]): CartPricing {
  const [quotes, setQuotes] = useState<Record<string, PriceQuote>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [summary, setSummary] = useState<CartQuoteSummary | null>(null);
  const [loading, setLoading] = useState(items.length > 0);
  const [valid, setValid] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setQuotes({});
    setErrors({});
    setSummary(null);
    setValid(false);
    setLoading(items.length > 0);

    if (!items.length) {
      setLoading(false);
      return () => {
        cancelled = true;
      };
    }

    requestCartQuote(items)
      .then((result) => {
        if (cancelled) return;
        const nextQuotes: Record<string, PriceQuote> = {};
        const nextErrors: Record<string, string> = {};
        for (const line of result.items) {
          const id = line.key ?? items[line.index]?.id;
          if (!id) continue;
          if (line.valid) nextQuotes[id] = line;
          else nextErrors[id] = line.error || "Unable to calculate this item.";
        }
        setQuotes(nextQuotes);
        setErrors(nextErrors);
        setSummary(result.summary);
        setValid(result.valid);
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        const message =
          error instanceof Error ? error.message : "Unable to calculate your cart.";
        setErrors(
          Object.fromEntries(items.map((item) => [item.id, message]))
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [items]);

  return {
    quotes,
    errors,
    summary,
    loading,
    complete:
      items.length > 0 &&
      !loading &&
      valid &&
      items.every((item) => Boolean(quotes[item.id]) && !errors[item.id]),
  };
}
