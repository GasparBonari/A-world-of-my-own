import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";

export const motionOptions = ["system", "on", "off"] as const;
export const qualityOptions = ["auto", "low", "medium", "high"] as const;
type ReducedMotion = typeof motionOptions[number];
export type QualityPreference = typeof qualityOptions[number];
export type CameraMode = "diorama" | "explore";

type SettingsState = {
  reducedMotion: ReducedMotion;
  quality: QualityPreference;
  lite: boolean;
  preferredCamera: CameraMode;
  setReducedMotion: (reducedMotion: ReducedMotion) => void;
  setQuality: (quality: QualityPreference) => void;
  setLite: (lite: boolean) => void;
  setPreferredCamera: (preferredCamera: CameraMode) => void;
};

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      reducedMotion: "system",
      quality: "auto",
      lite: false,
      preferredCamera: "diorama",
      setReducedMotion: (reducedMotion) => set({ reducedMotion }),
      setQuality: (quality) => set({ quality }),
      setLite: (lite) => set({ lite }),
      setPreferredCamera: (preferredCamera) => set({ preferredCamera }),
    }),
    { name: "my-world-settings" },
  ),
);

const reducedMotionQuery = "(prefers-reduced-motion: reduce)";

function subscribeToMotion(callback: () => void) {
  const media = window.matchMedia(reducedMotionQuery);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

export function useReducedMotion() {
  const preference = useSettingsStore((state) => state.reducedMotion);
  const system = useSyncExternalStore(subscribeToMotion, () => window.matchMedia(reducedMotionQuery).matches, () => false);
  return preference === "on" || (preference === "system" && system);
}
