"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { User } from "@/lib/types";
import {
  apiRequest,
  clearAuthSession,
  storeAuthSession,
} from "@/lib/api";
const palette = ["#4f46e5", "#7c3aed", "#0d9488", "#f97316", "#db2777", "#0ea5e9"];

interface BackendUser {
  id: string;
  name: string;
  email: string;
  role: "customer" | "admin" | "staff";
  avatarColor?: string;
  company?: string | null;
  phone?: string | null;
}

interface AuthResponse {
  user: BackendUser;
}

function mapUser(user: BackendUser): User {
  const colorIndex = [...user.email.toLowerCase()].reduce(
    (sum, char) => sum + char.charCodeAt(0),
    0
  );
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    company: user.company || undefined,
    phone: user.phone || undefined,
    avatarColor: user.avatarColor || palette[colorIndex % palette.length],
  };
}

interface AuthContextValue {
  user: User | null;
  ready: boolean;
  isAdmin: boolean;
  login: (email: string, password: string, mode?: "customer" | "admin") => Promise<User>;
  register: (
    name: string,
    email: string,
    phone: string,
    password: string,
    company?: string
  ) => Promise<User>;
  updateProfile: (profile: {
    name: string;
    email: string;
    company?: string;
    phone?: string;
  }) => Promise<User>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<User>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);
  const sessionEpoch = useRef(0);

  useEffect(() => {
    let active = true;
    const epoch = sessionEpoch.current;
    void apiRequest<BackendUser>("/auth/me")
      .then((backendUser) => {
        if (!active || sessionEpoch.current !== epoch) return;
        const nextUser = mapUser(backendUser);
        storeAuthSession({ user: nextUser });
        setUser(nextUser);
      })
      .catch(() => {
        if (!active || sessionEpoch.current !== epoch) return;
        clearAuthSession();
        setUser(null);
      })
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const expire = () => {
      sessionEpoch.current += 1;
      setUser(null);
    };
    window.addEventListener("dh:auth-expired", expire);
    return () => window.removeEventListener("dh:auth-expired", expire);
  }, []);

  const login = useCallback(async (
    email: string,
    password: string,
    mode: "customer" | "admin" = "customer"
  ) => {
    const authResponse = await apiRequest<AuthResponse>(
      mode === "admin" ? "/auth/admin/login" : "/auth/login",
      {
        method: "POST",
        authenticated: false,
        body: { email, password },
      }
    );
    const nextUser = mapUser(authResponse.user);
    sessionEpoch.current += 1;
    storeAuthSession({ user: nextUser });
    setUser(nextUser);
    return nextUser;
  }, []);

  const register = useCallback(
    async (name: string, email: string, phone: string, password: string, company?: string) => {
      const response = await apiRequest<AuthResponse>("/auth/register", {
        method: "POST",
        authenticated: false,
        body: { name, email, phone, password, company },
      });
      const nextUser = mapUser(response.user);
      sessionEpoch.current += 1;
      storeAuthSession({ user: nextUser });
      setUser(nextUser);
      return nextUser;
    },
    []
  );

  const updateProfile = useCallback(async (profile: {
    name: string;
    email: string;
    company?: string;
    phone?: string;
  }) => {
    const backendUser = await apiRequest<BackendUser>("/auth/profile", {
      method: "PATCH",
      body: profile,
    });
    const nextUser = mapUser(backendUser);
    sessionEpoch.current += 1;
    storeAuthSession({ user: nextUser });
    setUser(nextUser);
    return nextUser;
  }, []);

  const changePassword = useCallback(async (currentPassword: string, newPassword: string) => {
    const authResponse = await apiRequest<AuthResponse>("/auth/change-password", {
      method: "POST",
      body: { currentPassword, newPassword },
    });
    const nextUser = mapUser(authResponse.user);
    sessionEpoch.current += 1;
    storeAuthSession({ user: nextUser });
    setUser(nextUser);
    return nextUser;
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiRequest<{ revoked: boolean }>("/auth/logout", {
        method: "POST",
        authenticated: false,
      });
    } catch (error) {
      console.error("Could not revoke the sign-in session.", error);
    } finally {
      sessionEpoch.current += 1;
      clearAuthSession();
      setUser(null);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      ready,
      isAdmin: user?.role === "admin",
      login,
      register,
      updateProfile,
      changePassword,
      logout,
    }),
    [user, ready, login, register, updateProfile, changePassword, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
