import { create } from "zustand";
import type { PanelId } from "./uiStore";

export type InteractionFocus = { id: string; target: PanelId };

type InteractionState = {
  nearby: readonly InteractionFocus[];
  focused: InteractionFocus | null;
  point: { x: number; y: number } | null;
  requested: InteractionFocus | null;
  trigger: () => void;
};

export const useInteractionStore = create<InteractionState>((set) => ({
  nearby: [],
  focused: null,
  point: null,
  requested: null,
  trigger: () => set(({ focused }) => ({ requested: focused })),
}));
