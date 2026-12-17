"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { useInteractionStore } from "../state/interactionStore";
import { useReducedMotion, useSettingsStore } from "../state/settingsStore";
import { useUiStore } from "../state/uiStore";
import { useWorldStore } from "../state/worldStore";
import styles from "./CabinMarker.module.css";

type Rect = { left: number; top: number; right: number; bottom: number };

// Room for the pin and label above the door.
const labelAbove = 5;
const labelHalfWidth = 6;
// Room for the controls hint on wide screens.
const bottomBar = 4.5;

/** Where the door may be for the label to show: clear of the menu and of the camera buttons, wherever the layout put them. */
function measureBounds(width: number, height: number): Rect {
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  let top = document.querySelector("body > header")?.getBoundingClientRect().bottom ?? 0;
  let bottom = height - bottomBar * rem;
  const camera = document.querySelector("[role='group'][aria-label='Island camera']")?.getBoundingClientRect();
  if (camera && camera.height > 0) {
    if (camera.top > height / 2) bottom = Math.min(bottom, camera.top);
    else top = Math.max(top, camera.bottom);
  }
  const hint = document.querySelector('[data-mw="hint"]')?.getBoundingClientRect();
  if (hint && hint.top < height / 2) top = Math.max(top, hint.bottom);
  top += (0.5 + labelAbove) * rem;
  bottom = Math.max(top, bottom - 0.5 * rem);
  const side = Math.min(labelHalfWidth * rem, width / 2);
  return { left: side, top, right: width - side, bottom };
}

function Marker() {
  const ref = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    let bounds: Rect | null = null;
    function place() {
      const { marker } = useInteractionStore.getState();
      if (!element) return;
      // The canvas fills the layout viewport, so the world's percentages map onto it directly.
      const { clientWidth: width, clientHeight: height } = document.documentElement;
      bounds ??= measureBounds(width, height);
      const x = (marker?.x ?? 0) / 100 * width;
      const y = (marker?.y ?? 0) / 100 * height;
      // Off screen, behind the camera or under the controls, the label simply hides (owner, 2026-12-09).
      const shown = Boolean(marker && !marker.behind) && x >= bounds.left && x <= bounds.right && y >= bounds.top && y <= bounds.bottom;
      element.dataset.positioned = String(shown);
      if (!shown) return;
      element.style.setProperty("--marker-x", `${x}px`);
      element.style.setProperty("--marker-y", `${y}px`);
    }
    function remeasure() {
      bounds = null;
      place();
    }
    place();
    const unsubscribeMarker = useInteractionStore.subscribe((state, previous) => {
      if (state.marker !== previous.marker) place();
    });
    // The camera buttons change width with the camera mode.
    const unsubscribeWorld = useWorldStore.subscribe((state, previous) => {
      if (state.cameraMode !== previous.cameraMode) window.requestAnimationFrame(remeasure);
    });
    window.addEventListener("resize", remeasure);
    return () => {
      unsubscribeMarker();
      unsubscribeWorld();
      window.removeEventListener("resize", remeasure);
    };
  }, []);

  return (
    <div ref={ref} className={styles.marker} aria-hidden="true" data-mw="cabin-marker" data-reduced-motion={reducedMotion}>
      <div className={styles.pin}>
        <span className={styles.head} />
        <span className={styles.label}>
          <span className={styles.name}>The cabin</span>
          <span className={styles.sections}>About, projects &amp; CV</span>
        </span>
        {/* A stepped paper tail with a wood edge, joined to the label like a speech bubble. */}
        <svg className={styles.tail} viewBox="0 0 12 6" shapeRendering="crispEdges">
          <path className={styles.edge} d="M0 0h12v2H0zM2 2h8v2H2zM4 4h4v2H4z" />
          <path className={styles.fill} d="M2 0h8v2H2zM4 2h4v2H4z" />
        </svg>
      </div>
    </div>
  );
}

/** A pin over the cabin door from landing until the visitor first goes inside or opens any panel. */
export function CabinMarker() {
  const shown = useWorldStore((state) => state.status === "ready" && state.arrival === "landed" && !state.interior && !state.game);
  const covered = useUiStore((state) => Boolean(state.panel) || state.settingsOpen);
  const found = useSettingsStore((state) => state.cabinFound || state.lite);

  useEffect(() => {
    if (found) return;
    function check() {
      if (useUiStore.getState().panel || useWorldStore.getState().interior) useSettingsStore.getState().setCabinFound();
    }
    check();
    const unsubscribeUi = useUiStore.subscribe(check);
    const unsubscribeWorld = useWorldStore.subscribe((state, previous) => {
      if (state.interior !== previous.interior) check();
    });
    return () => {
      unsubscribeUi();
      unsubscribeWorld();
    };
  }, [found]);

  return shown && !covered && !found ? <Marker /> : null;
}
