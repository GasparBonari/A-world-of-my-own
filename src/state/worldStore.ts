import { create } from "zustand";
import type { SectionId } from "../content/sections";
import { useSettingsStore, type CameraMode, type QualityPreference } from "./settingsStore";

export type DioramaView = 0 | 1 | 2 | 3;
type Zoom = -1 | 0;

type WorldState = {
  status: "idle" | "loading" | "ready" | "lost" | "failed" | "unsupported";
  progress: number;
  autoQuality: Exclude<QualityPreference, "auto">;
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
  rotate: (step: -1 | 1) => void;
  setZoom: (zoom: Zoom) => void;
  setCameraMode: (cameraMode: CameraMode) => void;
  travelTo: (target: SectionId) => void;
  setInterior: (inside: boolean) => void;
  toggleCameraMode: () => void;
};

export const useWorldStore = create<WorldState>((set) => ({
  status: "idle",
  progress: 0,
  autoQuality: "medium",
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
  rotate: (step) => set(({ view }) => ({ view: ((view + step + 4) % 4) as DioramaView })),
  setZoom: (zoom) => set((state) => state.cameraMode === "explore"
    ? { exploreFar: zoom === -1 }
    : !state.interior && state.zoomAvailable && state.zoom !== zoom ? { zoom } : state),
  setCameraMode: (cameraMode) => set({ cameraMode, orbitButton: 0, orbitStep: 0 }),
  travelTo: (target) => set((state) => state.status === "ready" ? { travelTarget: target } : state),
  setInterior: (interior) => set((state) => state.interior === interior ? state : { interior }),
  toggleCameraMode: () => set(({ cameraMode }) => {
    const preferredCamera = cameraMode === "diorama" ? "explore" : "diorama";
    useSettingsStore.getState().setPreferredCamera(preferredCamera);
    return { cameraMode: preferredCamera, orbitButton: 0, orbitStep: 0 };
  }),
}));
