import { create } from "zustand";
import { useSettingsStore, type CameraMode, type QualityPreference } from "./settingsStore";

type View = 0 | 1 | 2 | 3;
type Zoom = -1 | 0;

type WorldState = {
  status: "idle" | "loading" | "ready" | "failed" | "unsupported";
  progress: number;
  autoQuality: Exclude<QualityPreference, "auto">;
  view: View;
  zoom: Zoom;
  rotating: boolean;
  zoomAvailable: boolean;
  cameraMode: CameraMode;
  interior: { exteriorCameraMode: CameraMode } | null;
  exploreFar: boolean;
  orbitButton: -1 | 0 | 1;
  orbitStep: number;
  rotate: (step: -1 | 1) => void;
  setZoom: (zoom: Zoom) => void;
  setCameraMode: (cameraMode: CameraMode) => void;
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
  interior: null,
  exploreFar: false,
  orbitButton: 0,
  orbitStep: 0,
  rotate: (step) => set(({ view }) => ({ view: ((view + step + 4) % 4) as View })),
  setZoom: (zoom) => set((state) => state.cameraMode === "explore"
    ? { exploreFar: zoom === -1 }
    : !state.interior && state.zoomAvailable && state.zoom !== zoom ? { zoom } : state),
  setCameraMode: (cameraMode) => set((state) => ({
    cameraMode: state.interior ? "diorama" : cameraMode,
    interior: state.interior ? { exteriorCameraMode: cameraMode } : null,
    orbitButton: 0,
    orbitStep: 0,
  })),
  setInterior: (inside) => set((state) => {
    if (inside === Boolean(state.interior)) return state;
    return {
      interior: inside ? { exteriorCameraMode: state.cameraMode } : null,
      cameraMode: inside ? "diorama" : state.interior?.exteriorCameraMode ?? "diorama",
      orbitButton: 0,
      orbitStep: 0,
    };
  }),
  toggleCameraMode: () => set((state) => {
    if (state.interior) return state;
    const preferredCamera = state.cameraMode === "diorama" ? "explore" : "diorama";
    useSettingsStore.getState().setPreferredCamera(preferredCamera);
    return { cameraMode: preferredCamera, orbitButton: 0, orbitStep: 0 };
  }),
}));
