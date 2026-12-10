"use client";

import dynamic from "next/dynamic";
import { useEffect, type MouseEvent } from "react";
import { sectionIdForPath } from "../content/sections";
import { useUiStore } from "../state/uiStore";
import { Panel } from "./Panel";
import styles from "./Panel.module.css";
import { panelTitle } from "./panelTitle";
import { panelHref, readPanelParam } from "./panelUrl";

// Section components and content load with the first panel, keeping them out
// of the island's initial JavaScript.
const PanelContent = dynamic(() => import("./PanelContent").then((module) => module.PanelContent), {
  ssr: false,
  loading: () => <p className={styles.loading} role="status">Loading…</p>,
});

/** Links inside a panel that point at another section open that panel instead of leaving the island. */
function openSectionLinks(event: MouseEvent) {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const anchor = event.target instanceof Element ? event.target.closest("a[href]") : null;
  if (!(anchor instanceof HTMLAnchorElement) || anchor.target || anchor.hasAttribute("download")) return;
  const url = new URL(anchor.href);
  const id = url.origin === window.location.origin ? sectionIdForPath(url.pathname) : undefined;
  if (!id) return;
  // Capture phase, so next/link sees the prevented click and does not navigate.
  event.preventDefault();
  useUiStore.getState().open(id);
}

export function PanelHost() {
  const panel = useUiStore((state) => state.panel);
  const close = useUiStore((state) => state.close);

  useEffect(() => {
    const requested = readPanelParam(window.location.search);
    if (requested) useUiStore.getState().open(requested);
    else if (new URLSearchParams(window.location.search).has("s")) {
      window.history.replaceState(null, "", panelHref(window.location.href, null));
    }
    return useUiStore.subscribe((state, previous) => {
      if (state.panel === previous.panel) return;
      window.history.replaceState(null, "", panelHref(window.location.href, state.panel));
    });
  }, []);

  const title = panel ? panelTitle(panel) : undefined;
  if (!panel || !title) return null;
  return (
    <Panel label={title} contentKey={panel} compact={panel === "contact" || panel === "cv"}
      onClose={close} onClickCapture={openSectionLinks}>
      <PanelContent id={panel} />
    </Panel>
  );
}
