import { create } from "zustand";
import type { PanelId } from "./uiStore";

export type InteractionFocus = { id: string; target: PanelId };

type InteractionState = {
  nearby: readonly InteractionFocus[];
  focused: InteractionFocus | null;
  point: { x: number; y: number } | null;
  /** The cabin door in viewport percent until the cabin is found (7c.5). `behind` is behind an Explore camera. */
  marker: { x: number; y: number; behind: boolean } | null;
  requested: InteractionFocus | null;
  trigger: () => void;
};

export const useInteractionStore = create<InteractionState>((set) => ({
  nearby: [],
  focused: null,
  point: null,
  marker: null,
  requested: null,
  trigger: () => set(({ focused }) => ({ requested: focused })),
}));
