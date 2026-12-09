import { create } from "zustand";
import type { SectionId } from "../content/sections";
import { useSettingsStore, type CameraMode, type QualityPreference } from "./settingsStore";

export type DioramaView = 0 | 1 | 2 | 3;
export type OverviewInset = { left: number; bottom: number; top?: number };
type Zoom = -1 | 0;

const overviewStart = {
  arrival: "overview",
  arrivalSkipped: false,
  overviewInset: { left: 0, bottom: 0 },
  view: 0,
  zoom: 0,
  rotating: false,
  zoomAvailable: false,
  cameraMode: "diorama",
  travelTarget: null,
  interior: false,
  exploreFar: false,
  orbitButton: 0,
  orbitStep: 0,
} as const;

type WorldState = {
  status: "idle" | "loading" | "ready" | "lost" | "failed" | "unsupported";
  progress: number;
  autoQuality: Exclude<QualityPreference, "auto">;
  arrival: "overview" | "flight" | "landed";
  arrivalSkipped: boolean;
  overviewInset: OverviewInset;
  view: DioramaView;
  zoom: Zoom;
  rotating: boolean;
  zoomAvailable: boolean;
  cameraMode: CameraMode;
  travelTarget: SectionId | null;
  interior: boolean;
  exploreFar: boolean;
  orbitButton: -1 | 0 | 1;
  orbitStep: number;
  /** Explore camera yaw in radians, published in steps of at least 2° for the compass. */
  heading: number;
  resetArrival: () => void;
  startArrival: (reducedMotion: boolean) => boolean;
  land: (skipped?: boolean) => boolean;
  rotate: (step: -1 | 1) => void;
  setZoom: (zoom: Zoom) => void;
  setCameraMode: (cameraMode: CameraMode) => void;
  travelTo: (target: SectionId) => void;
  setInterior: (inside: boolean) => void;
  toggleCameraMode: () => void;
};

export const useWorldStore = create<WorldState>((set, get) => ({
  status: "idle",
  progress: 0,
  autoQuality: "medium",
  heading: 0,
  ...overviewStart,
  resetArrival: () => set(overviewStart),
  startArrival: (reducedMotion) => {
    const { status, arrival } = get();
    if (status !== "ready" || arrival !== "overview") return false;
    if (reducedMotion) return get().land();
    set({ arrival: "flight" });
    return true;
  },
  land: (skipped = false) => {
    const { status, arrival } = get();
    if (status !== "ready" || arrival === "landed" || (skipped && arrival !== "flight")) return false;
    set({
      arrival: "landed",
      arrivalSkipped: skipped,
      overviewInset: overviewStart.overviewInset,
      cameraMode: useSettingsStore.getState().preferredCamera,
    });
    return true;
  },
  rotate: (step) => set(({ view }) => ({ view: ((view + step + 4) % 4) as DioramaView })),
  setZoom: (zoom) => set((state) => state.cameraMode === "explore"
    ? { exploreFar: zoom === -1 }
    : !state.interior && state.zoomAvailable && state.zoom !== zoom ? { zoom } : state),
  setCameraMode: (cameraMode) => set({ cameraMode, orbitButton: 0, orbitStep: 0 }),
  travelTo: (target) => set((state) => state.status === "ready" && state.arrival === "landed" ? { travelTarget: target } : state),
  setInterior: (interior) => set((state) => state.interior === interior ? state : { interior }),
  toggleCameraMode: () => set(({ cameraMode }) => {
    const preferredCamera = cameraMode === "diorama" ? "explore" : "diorama";
    useSettingsStore.getState().setPreferredCamera(preferredCamera);
    return { cameraMode: preferredCamera, orbitButton: 0, orbitStep: 0 };
  }),
}));
