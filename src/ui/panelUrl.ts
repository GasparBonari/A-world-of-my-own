import { isSectionId } from "../content/sections";
import { worldMapPanel, type PanelId } from "../state/uiStore";

const PARAM = "s";

/** The panel requested by a `?s=` query, or null when absent or unknown. */
export function readPanelParam(search: string): PanelId | null {
  const id = new URLSearchParams(search).get(PARAM);
  if (id === worldMapPanel) return id;
  return id !== null && isSectionId(id) ? id : null;
}

/** The same URL with `?s=` set to the panel, or removed when no panel is open. */
export function panelHref(href: string, panel: PanelId | null): string {
  const url = new URL(href);
  if (panel) url.searchParams.set(PARAM, panel);
  else url.searchParams.delete(PARAM);
  // Keep the slash in project ids readable: ?s=projects/surfbit
  return url.pathname + url.search.replaceAll("%2F", "/") + url.hash;
}
