"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { useInteractionStore } from "../state/interactionStore";
import { useReducedMotion, useSettingsStore } from "../state/settingsStore";
import { useUiStore } from "../state/uiStore";
import { useWorldStore } from "../state/worldStore";
import styles from "./CabinMarker.module.css";
import { placeMarker, type Rect } from "./markerEdge";

// Room for the pin and label above the door, and for the edge chip.
const labelAbove = 5;
const labelHalfWidth = 6;
const chipHalf = 1.25;
// The controls hint and compass on wide screens.
const bottomBar = 4.5;

/** The area the marker may use: clear of the menu and of the camera buttons, wherever the layout put them. */
function measureBounds(width: number, height: number): Rect {
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
  let top = document.querySelector("body > header")?.getBoundingClientRect().bottom ?? 0;
  let bottom = height - bottomBar * rem;
  const camera = document.querySelector("[role='group'][aria-label='Island camera']")?.getBoundingClientRect();
  if (camera && camera.height > 0) {
    if (camera.top > height / 2) bottom = Math.min(bottom, camera.top);
    else top = Math.max(top, camera.bottom);
  }
  top += (0.5 + labelAbove) * rem;
  bottom = Math.max(top, bottom - (0.5 + chipHalf) * rem);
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
      element.dataset.positioned = String(Boolean(marker));
      if (!marker) return;
      // The canvas fills the layout viewport, so the world's percentages map onto it directly.
      const { clientWidth: width, clientHeight: height } = document.documentElement;
      bounds ??= measureBounds(width, height);
      const centre = {
        x: Math.min(bounds.right, Math.max(bounds.left, width / 2)),
        y: Math.min(bounds.bottom, Math.max(bounds.top, height / 2)),
      };
      const placed = placeMarker(marker.x / 100 * width, marker.y / 100 * height, marker.behind, centre, bounds);
      element.dataset.edge = String(!placed.inside);
      element.style.setProperty("--marker-x", `${placed.x}px`);
      element.style.setProperty("--marker-y", `${placed.y}px`);
      const direction = (Math.round(placed.angle / (Math.PI / 4)) + 8) % 8;
      element.dataset.diagonal = String(direction % 2 === 1);
      element.style.setProperty("--marker-turn", `${Math.floor(direction / 2) * 90}deg`);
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
          <span className={styles.sections}>Projects, experience &amp; CV</span>
        </span>
        {/* A stepped paper tail with a wood edge, joined to the label like a speech bubble. */}
        <svg className={styles.tail} viewBox="0 0 12 6" shapeRendering="crispEdges">
          <path className={styles.edge} d="M0 0h12v2H0zM2 2h8v2H2zM4 4h4v2H4z" />
          <path className={styles.fill} d="M2 0h8v2H2zM4 2h4v2H4z" />
        </svg>
      </div>
      <div className={styles.chip}>
        {/* Pixel arrows pointing right and down-right, turned in 90° steps so they stay crisp. */}
        <svg className={styles.arrow} viewBox="0 0 12 12" shapeRendering="crispEdges">
          <path className={styles.straight} d="M0 5h6v2H0zM6 1h2v10H6zM8 3h2v6H8zM10 5h2v2h-2z" />
          <path className={styles.diagonal} d="M0 0h2v2H0zM2 2h2v2H2zM4 4h2v2H4zM6 6h2v2H6zM8 8h2v2H8zM4 10h8v2H4zM10 4h2v6h-2z" />
        </svg>
        The cabin
      </div>
    </div>
  );
}

/** A pin over the cabin door from landing until the visitor first goes inside or opens any panel. */
export function CabinMarker() {
  const shown = useWorldStore((state) => state.status === "ready" && state.arrival === "landed" && !state.interior);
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
