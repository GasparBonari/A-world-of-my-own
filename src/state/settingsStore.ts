import { useSyncExternalStore } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";

export const motionOptions = ["system", "on", "off"] as const;
export const qualityOptions = ["auto", "low", "medium", "high"] as const;
/** The island's time of day: the visitor's local clock or one fixed preset (10.2). */
export const timeOfDayOptions = ["clock", "morning", "day", "goldenHour", "night"] as const;
type ReducedMotion = typeof motionOptions[number];
export type QualityPreference = typeof qualityOptions[number];
export type CameraMode = "diorama" | "explore";
export type TimeOfDaySetting = typeof timeOfDayOptions[number];
export type FixedTimeOfDay = Exclude<TimeOfDaySetting, "clock">;

/** The preset the local clock shows at an hour from 0 to 23 (tune). */
export function timeOfDayAt(hour: number): FixedTimeOfDay {
  if (hour >= 6 && hour < 10) return "morning";
  if (hour >= 10 && hour < 17) return "day";
  if (hour >= 17 && hour < 20) return "goldenHour";
  return "night";
}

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
  /** Golden hour by default, the look of the references (owner, 2026-12-15). */
  timeOfDay: TimeOfDaySetting;
  setReducedMotion: (reducedMotion: ReducedMotion) => void;
  setQuality: (quality: QualityPreference) => void;
  setLite: (lite: boolean) => void;
  setPreferredCamera: (preferredCamera: CameraMode) => void;
  setSound: (sound: boolean) => void;
  setCabinFound: () => void;
  setSurfHud: (surfHud: boolean) => void;
  setTimeOfDay: (timeOfDay: TimeOfDaySetting) => void;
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
      timeOfDay: "goldenHour",
      setReducedMotion: (reducedMotion) => set({ reducedMotion }),
      setQuality: (quality) => set({ quality }),
      setLite: (lite) => set({ lite }),
      setPreferredCamera: (preferredCamera) => set({ preferredCamera }),
      setSound: (sound) => set({ sound }),
      setCabinFound: () => set({ cabinFound: true }),
      setSurfHud: (surfHud) => set({ surfHud }),
      setTimeOfDay: (timeOfDay) => set({ timeOfDay }),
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

// The clock is read each minute, so the island turns over within a minute of the hour.
function subscribeToClock(callback: () => void) {
  const timer = window.setInterval(callback, 60_000);
  return () => window.clearInterval(timer);
}

const currentHour = () => new Date().getHours();

/** The preset the Time of day setting shows now: the island's and the hero's sky. */
export function useTimeOfDay(): FixedTimeOfDay {
  const setting = useSettingsStore((state) => state.timeOfDay);
  const hour = useSyncExternalStore(subscribeToClock, currentHour, () => 18);
  return setting === "clock" ? timeOfDayAt(hour) : setting;
}

export function useReducedMotion() {
  const preference = useSettingsStore((state) => state.reducedMotion);
  const system = useSyncExternalStore(subscribeToMotion, () => window.matchMedia(reducedMotionQuery).matches, () => false);
  return preference === "on" || (preference === "system" && system);
}
