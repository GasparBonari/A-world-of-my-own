import { create } from "zustand";
import type { SectionId } from "../content/sections";

/** The cabin world map's close-up: a panel with no page or menu entry. */
export const worldMapPanel = "world-map";
export type PanelId = SectionId | typeof worldMapPanel;

type UiState = {
  /** The section or close-up shown in a panel over the island, if any. */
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
