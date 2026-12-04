import { create } from "zustand";
import type { SectionId } from "../content/sections";

type UiState = {
  /** The section shown in a panel over the island, if any. */
  panel: SectionId | null;
  heroDismissed: boolean;
  settingsOpen: boolean;
  open: (id: SectionId) => void;
  close: () => void;
};

export const useUiStore = create<UiState>((set) => ({
  panel: null,
  heroDismissed: false,
  settingsOpen: false,
  open: (panel) => set({ panel, settingsOpen: false }),
  close: () => set({ panel: null }),
}));
