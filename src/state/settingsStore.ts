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
  /** The first-landing controls hint has been shown and dismissed (7c.4). */
  controlsSeen: boolean;
  /** The visitor has entered the cabin or opened a panel, so the cabin marker is done (7c.5). */
  cabinFound: boolean;
  setReducedMotion: (reducedMotion: ReducedMotion) => void;
  setQuality: (quality: QualityPreference) => void;
  setLite: (lite: boolean) => void;
  setPreferredCamera: (preferredCamera: CameraMode) => void;
  setControlsSeen: () => void;
  setCabinFound: () => void;
};

/**
 * Stored settings from before version 1 switch to the Explore camera, the new default (D92). Version 0 saved
 * "diorama" on every first visit, so it was never a choice.
 */
export function migrateSettings(persisted: unknown, version: number) {
  const state = persisted as SettingsState;
  return version < 1 ? { ...state, preferredCamera: "explore" as const } : state;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      reducedMotion: "system",
      quality: "auto",
      lite: false,
      preferredCamera: "explore",
      controlsSeen: false,
      cabinFound: false,
      setReducedMotion: (reducedMotion) => set({ reducedMotion }),
      setQuality: (quality) => set({ quality }),
      setLite: (lite) => set({ lite }),
      setPreferredCamera: (preferredCamera) => set({ preferredCamera }),
      setControlsSeen: () => set({ controlsSeen: true }),
      setCabinFound: () => set({ cabinFound: true }),
    }),
    { name: "my-world-settings", version: 1, migrate: migrateSettings },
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
