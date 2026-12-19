"use client";

import React, { createContext, useContext, useEffect, useState } from "react";
import { fetchApi, fetchApiWithStatus } from "./api";

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: "admin" | "nakes" | "kemenkes" | "dokter_paru";
  nik: string | null;
  jabatan: string | null;
  faskes: string;
}

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<{ ok: boolean; message?: string; user?: AuthUser }>;
  logout: () => Promise<void>;
  updateLocalUser: (nextUser: AuthUser) => void;
}

const AuthContext = createContext<AuthContextValue>({
  user: null,
  loading: true,
  login: async () => ({ ok: false }),
  logout: async () => {},
  updateLocalUser: () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("nusa_token");
    const cachedUser = localStorage.getItem("nusa_user");

    if (!token) {
      setLoading(false);
      return;
    }

    if (cachedUser) {
      try {
        setUser(JSON.parse(cachedUser));
      } catch {}
    }

    fetchApi<{ user: AuthUser }>("/auth/me").then((res) => {
      if (res?.user) {
        setUser(res.user);
        localStorage.setItem("nusa_user", JSON.stringify(res.user));
      } else {
        localStorage.removeItem("nusa_token");
        localStorage.removeItem("nusa_user");
        setUser(null);
      }
      setLoading(false);
    });
  }, []);

  const login = async (email: string, password: string) => {
    const res = await fetchApiWithStatus<{ token?: string; user?: AuthUser; message?: string }>(
      "/auth/login",
      {
        method: "POST",
        body: JSON.stringify({ email, password }),
      }
    );

    if (res.ok && res.data?.token && res.data?.user) {
      localStorage.setItem("nusa_token", res.data.token);
      localStorage.setItem("nusa_user", JSON.stringify(res.data.user));
      setUser(res.data.user);
      return { ok: true, user: res.data.user };
    }

    return { ok: false, message: res.data?.message || "Gagal masuk. Periksa koneksi backend Laravel." };
  };

  const logout = async () => {
    await fetchApi("/auth/logout", { method: "POST" });
    localStorage.removeItem("nusa_token");
    localStorage.removeItem("nusa_user");
    setUser(null);
  };

  const updateLocalUser = (nextUser: AuthUser) => {
    setUser(nextUser);
    localStorage.setItem("nusa_user", JSON.stringify(nextUser));
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, updateLocalUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
