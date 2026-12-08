import { create } from "zustand";
import type { SectionId } from "../content/sections";

/** Panels show sections only. */
export type PanelId = SectionId;

type UiState = {
  /** The section shown in a panel over the island, if any. */
  panel: PanelId | null;
  heroDismissed: boolean;
  settingsOpen: boolean;
  open: (id: PanelId) => void;
  close: () => void;
};

export const useUiStore = create<UiState>((set) => ({
  panel: null,
  heroDismissed: false,
  settingsOpen: false,
  open: (panel) => set({ panel, settingsOpen: false }),
  close: () => set({ panel: null }),
}));
