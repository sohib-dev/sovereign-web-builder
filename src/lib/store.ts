"use client";

import { create } from "zustand";

interface AppState {
  themeMode: "dark" | "light";
  setThemeMode: (mode: "dark" | "light") => void;
  toggleTheme: () => void;
}

export const useAppStore = create<AppState>((set) => ({
  themeMode: "light",
  setThemeMode: (mode) => {
    if (typeof window !== "undefined") {
      localStorage.setItem("sovereign_theme_mode", mode);
    }
    set({ themeMode: mode });
  },
  toggleTheme: () =>
    set((state) => {
      const next = state.themeMode === "dark" ? "light" : "dark";
      if (typeof window !== "undefined") {
        localStorage.setItem("sovereign_theme_mode", next);
      }
      return { themeMode: next };
    }),
}));
