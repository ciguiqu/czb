"use client";
import { create } from "zustand";
import { persist } from "zustand/middleware";

interface AppState {
  dark: boolean;
  voice: string;
  soundEnabled: boolean;
  location: string;
  manualLocation: string;
  currentTime: string;
  toggleDark: () => void;
  setVoice: (v: string) => void;
  toggleSound: () => void;
  setLocation: (l: string) => void;
  setManualLocation: (l: string) => void;
  setCurrentTime: (t: string) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      dark: false,
      voice: "默认女声",
      soundEnabled: true,
      location: "",
      manualLocation: "",
      currentTime: "",
      toggleDark: () => {
        const v = !get().dark;
        set({ dark: v });
        if (typeof document !== "undefined") {
          document.documentElement.classList.toggle("dark", v);
        }
      },
      setVoice: (v) => set({ voice: v }),
      toggleSound: () => set({ soundEnabled: !get().soundEnabled }),
      setLocation: (l) => set({ location: l }),
      setManualLocation: (l) => set({ manualLocation: l }),
      setCurrentTime: (t) => set({ currentTime: t }),
    }),
    { name: "zm-app" }
  )
);
