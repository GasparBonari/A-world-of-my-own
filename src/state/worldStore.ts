import { create } from "zustand";
import type { SectionId } from "../content/sections";
import type { GameId } from "../games/core/session";
import { useSettingsStore, type CameraMode, type QualityPreference } from "./settingsStore";

export type DioramaView = 0 | 1 | 2 | 3;
export type OverviewInset = { left: number; bottom: number; top?: number };
type Zoom = -1 | 0;

/** Overview pins (7d.1, D103). The world places them and the UI names them, both by these ids. */
export const landmarkIds = ["cabin", "beach", "campsite", "lift", "lighthouse"] as const;
export type LandmarkId = (typeof landmarkIds)[number];
/** Games played in place on the island under the Explore camera, rather than on a stage of their own (D111). */
export const inPlaceGames: ReadonlySet<GameId> = new Set(["surf"]);
/** A spot to stand on and the heading to face, in world X and Z. */
export type StandPoint = { x: number; z: number; facing: number };

const overviewStart = {
  arrival: "overview",
  arrivalSkipped: false,
  startAt: null,
  map: null,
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
  game: null,
  gameCamera: null,
} as const;

type WorldState = {
  status: "idle" | "loading" | "ready" | "lost" | "failed" | "unsupported";
  progress: number;
  autoQuality: Exclude<QualityPreference, "auto">;
  arrival: "overview" | "flight" | "landed";
  arrivalSkipped: boolean;
  /** The landmark the visitor chose to explore from, or the beach. `at` stands the player at a spot there. */
  startAt: { id: LandmarkId; at?: StandPoint } | null;
  map: "up" | "open" | "down" | null;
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
  /** The game active on the island or on its own stage. */
  game: GameId | null;
  /** The camera to restore when an in-place game ends. */
  gameCamera: CameraMode | null;
  resetArrival: () => void;
  startArrival: (reducedMotion: boolean, startAt?: LandmarkId) => boolean;
  land: (skipped?: boolean) => boolean;
  toggleMap: (reducedMotion: boolean) => boolean;
  chooseMapPin: (id: LandmarkId, reducedMotion: boolean) => void;
  rotate: (step: -1 | 1) => void;
  setZoom: (zoom: Zoom) => void;
  setCameraMode: (cameraMode: CameraMode) => void;
  travelTo: (target: SectionId) => void;
  setInterior: (inside: boolean) => void;
  toggleCameraMode: () => void;
  startGame: (game: GameId) => void;
  endGame: (returnTo?: { id: LandmarkId; at: StandPoint }) => void;
};

export const useWorldStore = create<WorldState>((set, get) => ({
  status: "idle",
  progress: 0,
  autoQuality: "high",
  ...overviewStart,
  resetArrival: () => set(overviewStart),
  startArrival: (reducedMotion, startAt) => {
    const { status, arrival } = get();
    if (status !== "ready" || arrival !== "overview") return false;
    // Moves the player first, so the flight (or the cut) ends on the chosen place.
    set({ startAt: startAt ? { id: startAt } : null });
    if (reducedMotion) return get().land();
    set({ arrival: "flight" });
    return true;
  },
  toggleMap: (reducedMotion) => {
    const { status, arrival, game, map } = get();
    if (status !== "ready" || arrival !== "landed" || game) return false;
    const opening = !map || map === "down";
    set({ map: opening ? (reducedMotion ? "open" : "up") : (reducedMotion ? null : "down"), travelTarget: null });
    return true;
  },
  chooseMapPin: (id, reducedMotion) => {
    if (get().map !== "open") return;
    set({ startAt: { id }, map: reducedMotion ? null : "down", interior: false });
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
  // Browsing panels over the map or a game leaves the player in place.
  travelTo: (target) => set((state) => state.status === "ready" && state.arrival === "landed" && !state.game && !state.map
    ? { travelTarget: target } : state),
  setInterior: (interior) => set((state) => state.interior === interior ? state : { interior }),
  toggleCameraMode: () => set(({ cameraMode }) => {
    const preferredCamera = cameraMode === "diorama" ? "explore" : "diorama";
    useSettingsStore.getState().setPreferredCamera(preferredCamera);
    return { cameraMode: preferredCamera, orbitButton: 0, orbitStep: 0 };
  }),
  startGame: (game) => set((state) => {
    if (state.status !== "ready" || state.arrival !== "landed" || state.game || state.map) return state;
    if (!inPlaceGames.has(game)) return { game, travelTarget: null };
    return { game, travelTarget: null, gameCamera: state.cameraMode, cameraMode: "explore", orbitButton: 0, orbitStep: 0 };
  }),
  endGame: (returnTo) => set(({ gameCamera, cameraMode, startAt, interior }) => ({
    game: null, gameCamera: null, cameraMode: gameCamera ?? cameraMode,
    startAt: gameCamera && returnTo ? { ...returnTo } : startAt,
    interior: gameCamera && returnTo ? false : interior,
  })),
}));
