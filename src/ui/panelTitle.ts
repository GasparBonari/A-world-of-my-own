import { getSection } from "../content/sections";
import type { PanelId } from "../state/uiStore";

export function panelTitle(id: PanelId): string | undefined {
  return getSection(id)?.title;
}
