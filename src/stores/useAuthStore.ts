"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";

interface UserInfo {
  email: string;
  nickname: string;
  hasAvatar: boolean;
}

interface AuthState {
  user: UserInfo | null;
  setUser: (u: UserInfo | null) => void;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      setUser: (u) => set({ user: u }),
      logout: async () => {
        await fetch("/api/auth/logout", { method: "POST" });
        set({ user: null });
      },
      refresh: async () => {
        try {
          const r = await fetch("/api/me", { cache: "no-store" });
          if (r.ok) {
            const d = await r.json();
            set({ user: d.user });
          } else {
            set({ user: null });
          }
        } catch {
          set({ user: null });
        }
      },
    }),
    { name: "zm-auth" }
  )
);
