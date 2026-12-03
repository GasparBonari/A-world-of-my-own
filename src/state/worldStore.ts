import { create } from "zustand";

type View = 0 | 1 | 2 | 3;
type Zoom = -1 | 0;

type WorldState = {
  status: "idle" | "loading" | "ready" | "failed" | "unsupported";
  progress: number;
  view: View;
  zoom: Zoom;
  rotating: boolean;
  zoomAvailable: boolean;
  rotate: (step: -1 | 1) => void;
  setZoom: (zoom: Zoom) => void;
};

export const useWorldStore = create<WorldState>((set) => ({
  status: "idle",
  progress: 0,
  view: 0,
  zoom: 0,
  rotating: false,
  zoomAvailable: false,
  rotate: (step) => set(({ view }) => ({ view: ((view + step + 4) % 4) as View })),
  setZoom: (zoom) => set((state) => state.zoomAvailable && state.zoom !== zoom ? { zoom } : state),
}));
