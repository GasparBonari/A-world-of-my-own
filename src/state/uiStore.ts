import { create } from "zustand";
import type { SectionId } from "../content/sections";

type UiState = {
  /** The section shown in a panel over the island, if any. */
  panel: SectionId | null;
  open: (id: SectionId) => void;
  close: () => void;
};

export const useUiStore = create<UiState>((set) => ({
  panel: null,
  open: (panel) => set({ panel }),
  close: () => set({ panel: null }),
}));
