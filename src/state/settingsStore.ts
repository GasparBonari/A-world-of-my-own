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
  /** The island's sound: off until the visitor turns it on (7d.10). */
  sound: boolean;
  /** The visitor has entered the cabin or opened a panel, so the cabin marker is done (7c.5). */
  cabinFound: boolean;
  /** The surf HUD bar; hidden, only a Pause button stays on screen. */
  surfHud: boolean;
  setReducedMotion: (reducedMotion: ReducedMotion) => void;
  setQuality: (quality: QualityPreference) => void;
  setLite: (lite: boolean) => void;
  setPreferredCamera: (preferredCamera: CameraMode) => void;
  setSound: (sound: boolean) => void;
  setCabinFound: () => void;
  setSurfHud: (surfHud: boolean) => void;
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
      sound: false,
      cabinFound: false,
      surfHud: true,
      setReducedMotion: (reducedMotion) => set({ reducedMotion }),
      setQuality: (quality) => set({ quality }),
      setLite: (lite) => set({ lite }),
      setPreferredCamera: (preferredCamera) => set({ preferredCamera }),
      setSound: (sound) => set({ sound }),
      setCabinFound: () => set({ cabinFound: true }),
      setSurfHud: (surfHud) => set({ surfHud }),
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
