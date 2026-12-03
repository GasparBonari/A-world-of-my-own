import { create } from "zustand";
import { persist } from "zustand/middleware";

type ReducedMotion = "system" | "on" | "off";
export type CameraMode = "diorama" | "explore";

type SettingsState = {
  reducedMotion: ReducedMotion;
  preferredCamera: CameraMode;
  setReducedMotion: (reducedMotion: ReducedMotion) => void;
  setPreferredCamera: (preferredCamera: CameraMode) => void;
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      reducedMotion: "system",
      preferredCamera: "diorama",
      setReducedMotion: (reducedMotion) => set({ reducedMotion }),
      setPreferredCamera: (preferredCamera) => set({ preferredCamera }),
    }),
    { name: "my-world-settings" },
  ),
);
