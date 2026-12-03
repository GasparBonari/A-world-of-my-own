import { create } from "zustand";

type InputState = {
  touchMove: { x: number; y: number };
  touchRun: boolean;
  touchInteract: boolean;
};

export const useInputStore = create<InputState>(() => ({
  touchMove: { x: 0, y: 0 },
  touchRun: false,
  touchInteract: false,
}));
