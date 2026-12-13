import { create } from "zustand";

export type PlayerState = {
  position: { x: number; y: number; z: number };
  velocity: { x: number; z: number };
  facing: number;
  /** Override the Explore aim and pitch while surfing. */
  focusHeight?: number;
  focusPitch?: number;
  state: "idle" | "walk" | "run" | "interact" | "sit" | "type" | "stand";
};

export const usePlayerStore = create<PlayerState>(() => ({
  position: { x: 0, y: 0, z: 0 },
  facing: 0,
  velocity: { x: 0, z: 0 },
  state: "idle",
}));
