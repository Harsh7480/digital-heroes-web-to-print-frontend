"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { CartItem } from "@/lib/types";

const STORAGE_KEY = "dh_cart";

type CartInput = Omit<CartItem, "id">;

interface CartContextValue {
  items: CartItem[];
  count: number;
  subtotal: number;
  addItem: (item: CartInput) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clear: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function makeId(): string {
  return `ci-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setItems(JSON.parse(raw) as CartItem[]);
    } catch {
      // ignore malformed storage
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch {
      // storage unavailable
    }
  }, [items, ready]);

  const addItem = useCallback((input: CartInput) => {
    setItems((prev) => {
      const match = prev.find(
        (item) =>
          item.productSlug === input.productSlug &&
          item.size === input.size &&
          item.stock === input.stock &&
          item.finish === input.finish &&
          item.turnaround === input.turnaround &&
          JSON.stringify(item.configuration ?? {}) ===
            JSON.stringify(input.configuration ?? {}) &&
          item.designId === input.designId &&
          item.artwork === input.artwork &&
          item.uploadId === input.uploadId
      );
      if (match) {
        return prev.map((item) =>
          item.id === match.id
            ? {
                ...item,
                quantity: item.quantity + input.quantity,
                total:
                  Math.round(
                    item.unitPrice * (item.quantity + input.quantity) * 100
                  ) / 100,
              }
            : item
        );
      }
      return [...prev, { ...input, id: makeId() }];
    });
  }, []);

  const removeItem = useCallback((id: string) => {
    setItems((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const updateQuantity = useCallback((id: string, quantity: number) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              quantity: Math.max(1, quantity),
              total:
                Math.round(item.unitPrice * Math.max(1, quantity) * 100) / 100,
            }
          : item
      )
    );
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const count = useMemo(
    () => items.reduce((sum, item) => sum + item.quantity, 0),
    [items]
  );
  const subtotal = useMemo(
    () => Math.round(items.reduce((sum, item) => sum + item.total, 0) * 100) / 100,
    [items]
  );

  const value = useMemo<CartContextValue>(
    () => ({ items, count, subtotal, addItem, removeItem, updateQuantity, clear }),
    [items, count, subtotal, addItem, removeItem, updateQuantity, clear]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
