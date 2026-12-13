import { create } from "zustand";
import type { GameId } from "../games/core/session";
import type { PanelId } from "./uiStore";
import type { LandmarkId } from "./worldStore";

export type InteractionAction = { panel: PanelId } | { game: GameId; label: string };
export type InteractionFocus = { id: string; action: InteractionAction };

type InteractionState = {
  nearby: readonly InteractionFocus[];
  focused: InteractionFocus | null;
  point: { x: number; y: number } | null;
  /** The cabin door in viewport percent until the cabin is found (7c.5). `behind` is behind an Explore camera. */
  marker: { x: number; y: number; behind: boolean } | null;
  /** Overview pins in viewport percent, in `landmarkIds` order (7d.1). Null outside the overview. */
  pins: readonly { id: LandmarkId; x: number; y: number }[] | null;
  requested: InteractionFocus | null;
  trigger: () => void;
};

export const useInteractionStore = create<InteractionState>((set) => ({
  nearby: [],
  focused: null,
  point: null,
  marker: null,
  pins: null,
  requested: null,
  trigger: () => set(({ focused }) => ({ requested: focused })),
}));
