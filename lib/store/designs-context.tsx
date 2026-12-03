"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { Design, DesignStatus } from "@/lib/types";
import { designs as seedDesigns } from "@/lib/data";

const STORAGE_KEY = "dh_designs";

interface SaveDesignInput {
  name: string;
  product: string;
  from: string;
  to: string;
  thumbnail?: string | null;
  customer?: string;
}

interface DesignsContextValue {
  designs: Design[];
  saveDesign: (input: SaveDesignInput) => Design;
  removeDesign: (id: string) => void;
  updateStatus: (id: string, status: DesignStatus) => void;
}

const DesignsContext = createContext<DesignsContextValue | null>(null);

const initialSeed: Design[] = seedDesigns.filter(
  (design) => design.customer === "Amara Okafor"
);

export function DesignsProvider({ children }: { children: React.ReactNode }) {
  const [designs, setDesigns] = useState<Design[]>(initialSeed);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setDesigns(JSON.parse(raw) as Design[]);
    } catch {
      // ignore malformed storage
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(designs));
    } catch {
      // storage unavailable
    }
  }, [designs, ready]);

  const saveDesign = useCallback((input: SaveDesignInput) => {
    const design: Design = {
      id: `d-${Date.now()}`,
      name: input.name,
      product: input.product,
      customer: input.customer ?? "Amara Okafor",
      updated: new Date().toISOString().slice(0, 10),
      status: "Draft",
      from: input.from,
      to: input.to,
      thumbnail: input.thumbnail ?? null,
    };
    setDesigns((prev) => [design, ...prev]);
    return design;
  }, []);

  const removeDesign = useCallback((id: string) => {
    setDesigns((prev) => prev.filter((design) => design.id !== id));
  }, []);

  const updateStatus = useCallback((id: string, status: DesignStatus) => {
    setDesigns((prev) =>
      prev.map((design) => (design.id === id ? { ...design, status } : design))
    );
  }, []);

  const value = useMemo<DesignsContextValue>(
    () => ({ designs, saveDesign, removeDesign, updateStatus }),
    [designs, saveDesign, removeDesign, updateStatus]
  );

  return <DesignsContext.Provider value={value}>{children}</DesignsContext.Provider>;
}

export function useDesigns(): DesignsContextValue {
  const ctx = useContext(DesignsContext);
  if (!ctx) throw new Error("useDesigns must be used within DesignsProvider");
  return ctx;
}
