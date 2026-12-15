import { create } from "zustand";
import type { EasterEggNoteId } from "../content/easterEggs";
import type { GameId } from "../games/core/session";
import type { PanelId } from "./uiStore";
import type { LandmarkId } from "./worldStore";

/** An easter egg's world reaction (10.8): the lighthouse signals in Morse, or the sandcastle falls and rebuilds. */
export type EggEffect = "morse" | "sandcastle";
/** An easter egg: a short note, a reaction in the world, or both (10.8). */
export type EggAction = { label: string; note?: EasterEggNoteId; effect?: EggEffect };
export type InteractionAction = { panel: PanelId } | { game: GameId; label: string } | EggAction;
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
  /** The easter egg note on show, until the player closes it or walks away (10.8). */
  note: EasterEggNoteId | null;
  trigger: () => void;
};

export const useInteractionStore = create<InteractionState>((set) => ({
  nearby: [],
  focused: null,
  point: null,
  marker: null,
  pins: null,
  requested: null,
  note: null,
  trigger: () => set(({ focused }) => ({ requested: focused })),
}));
