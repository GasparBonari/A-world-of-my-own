import { create } from "zustand";
import { persist } from "zustand/middleware";

type ReducedMotion = "system" | "on" | "off";

type SettingsState = {
  reducedMotion: ReducedMotion;
  setReducedMotion: (reducedMotion: ReducedMotion) => void;
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      reducedMotion: "system",
      setReducedMotion: (reducedMotion) => set({ reducedMotion }),
    }),
    { name: "my-world-settings" },
  ),
);
