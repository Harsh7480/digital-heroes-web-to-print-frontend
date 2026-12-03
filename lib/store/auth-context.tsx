"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { User } from "@/lib/types";
import { isSupabaseConfigured, supabase } from "@/lib/supabase/client";

const STORAGE_KEY = "dh_user";
const palette = ["#4f46e5", "#7c3aed", "#0d9488", "#f97316", "#db2777", "#0ea5e9"];

function nameFromEmail(email: string): string {
  const local = email.split("@")[0] ?? "Hero";
  return local
    .split(/[._\-+]/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

function buildUser(email: string, name?: string): User {
  const lower = email.toLowerCase();
  const role: User["role"] =
    lower.startsWith("admin") || lower.includes("+admin") ? "admin" : "customer";
  const sum = [...lower].reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return {
    id: `u-${Math.abs(sum)}`,
    name: name?.trim() || nameFromEmail(email) || "Digital Hero",
    email,
    role,
    avatarColor: palette[sum % palette.length],
  };
}

interface AuthContextValue {
  user: User | null;
  ready: boolean;
  isAdmin: boolean;
  login: (email: string, password: string) => Promise<User>;
  register: (name: string, email: string, password: string) => Promise<User>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) setUser(JSON.parse(raw) as User);
    } catch {
      // ignore malformed storage
    }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      if (user) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(user));
      else window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // storage unavailable
    }
  }, [user, ready]);

  const login = useCallback(async (email: string, password: string) => {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw new Error(error.message);
    } else {
      await new Promise((resolve) => setTimeout(resolve, 500));
      if (password.length < 6) {
        throw new Error("Password must be at least 6 characters.");
      }
    }
    const nextUser = buildUser(email);
    setUser(nextUser);
    return nextUser;
  }, []);

  const register = useCallback(
    async (name: string, email: string, password: string) => {
      if (isSupabaseConfigured && supabase) {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: name } },
        });
        if (error) throw new Error(error.message);
      } else {
        await new Promise((resolve) => setTimeout(resolve, 600));
        if (password.length < 6) {
          throw new Error("Password must be at least 6 characters.");
        }
      }
      const nextUser = buildUser(email, name);
      setUser(nextUser);
      return nextUser;
    },
    []
  );

  const logout = useCallback(() => setUser(null), []);

  const value = useMemo<AuthContextValue>(
    () => ({ user, ready, isAdmin: user?.role === "admin", login, register, logout }),
    [user, ready, login, register, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
