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
  updateItem: (id: string, changes: Partial<CartInput>) => void;
  clear: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function makeId(): string {
  return `ci-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === "object" && !Array.isArray(value));
}

function storedCartItems(value: unknown): CartItem[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry): CartItem[] => {
    if (!isRecord(entry)) return [];
    if (
      typeof entry.id !== "string" ||
      typeof entry.productSlug !== "string" ||
      typeof entry.productName !== "string"
    ) {
      return [];
    }
    const quantity = Number(entry.quantity);
    if (!Number.isFinite(quantity) || quantity < 1) return [];
    return [{
      id: entry.id,
      ...(typeof entry.productId === "string" ? { productId: entry.productId } : {}),
      productSlug: entry.productSlug,
      productName: entry.productName,
      from: typeof entry.from === "string" ? entry.from : "#4f46e5",
      to: typeof entry.to === "string" ? entry.to : "#7c3aed",
      icon: typeof entry.icon === "string" ? entry.icon : "Package",
      size: typeof entry.size === "string" ? entry.size : "",
      stock: typeof entry.stock === "string" ? entry.stock : "",
      finish: typeof entry.finish === "string" ? entry.finish : "",
      turnaround: typeof entry.turnaround === "string" ? entry.turnaround : "",
      ...(Number.isFinite(Number(entry.minQty)) ? { minQty: Number(entry.minQty) } : {}),
      quantity: Math.floor(quantity),
      unitPrice: Number.isFinite(Number(entry.unitPrice)) ? Number(entry.unitPrice) : 0,
      total: Number.isFinite(Number(entry.total)) ? Number(entry.total) : 0,
      ...(isRecord(entry.configuration)
        ? {
            configuration: Object.fromEntries(
              Object.entries(entry.configuration).filter(
                (pair): pair is [string, string] => typeof pair[1] === "string"
              )
            ),
          }
        : {}),
      artwork: typeof entry.artwork === "string" ? entry.artwork : null,
      uploadId: typeof entry.uploadId === "string" ? entry.uploadId : null,
      designId: typeof entry.designId === "string" ? entry.designId : null,
    }];
  });
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setItems(storedCartItems(JSON.parse(raw)));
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
              quantity: Math.max(Math.max(1, item.minQty ?? 1), quantity),
            }
          : item
      )
    );
  }, []);

  const updateItem = useCallback((id: string, changes: Partial<CartInput>) => {
    setItems((prev) =>
      prev.map((item) => {
        if (item.id !== id) return item;
        const next = { ...item, ...changes };
        return {
          ...next,
          quantity: Math.max(
            Math.max(1, next.minQty ?? 1),
            Number(next.quantity) || 1
          ),
        };
      })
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
    () => ({ items, count, subtotal, addItem, removeItem, updateQuantity, updateItem, clear }),
    [items, count, subtotal, addItem, removeItem, updateQuantity, updateItem, clear]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
