import { getSection } from "../content/sections";
import { worldMapPanel, type PanelId } from "../state/uiStore";

export function panelTitle(id: PanelId): string | undefined {
  return id === worldMapPanel ? "World map" : getSection(id)?.title;
}
