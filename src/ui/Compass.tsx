"use client";

import { useLayoutEffect, useRef } from "react";
import { useReducedMotion } from "../state/settingsStore";
import { useWorldStore } from "../state/worldStore";
import styles from "./Compass.module.css";
import { nearestTurn, northTurn } from "./compassTurn";

type World = ReturnType<typeof useWorldStore.getState>;

/** Decorative: a store subscription writes the turn as a CSS variable, so heading changes never re-render React. */
export function Compass() {
  const ref = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    let turn = Number.NaN;
    function place({ cameraMode, view, heading }: World, ease: boolean) {
      if (!element) return;
      const target = northTurn(cameraMode, view, heading);
      turn = Number.isNaN(turn) ? target : nearestTurn(turn, target);
      // Only a diorama view step eases, in time with the camera's spin. Orbit steps are already small.
      element.dataset.ease = String(ease && !reducedMotion);
      element.style.setProperty("--compass-turn", `${turn}deg`);
    }
    place(useWorldStore.getState(), false);
    return useWorldStore.subscribe((state, previous) => {
      const explore = state.cameraMode === "explore";
      if (state.cameraMode !== previous.cameraMode || (explore ? state.heading !== previous.heading : state.view !== previous.view)) {
        place(state, !explore && state.cameraMode === previous.cameraMode);
      }
    });
  }, [reducedMotion]);

  return (
    <div ref={ref} className={styles.compass} aria-hidden="true" data-mw="compass">
      <div className={styles.rose}>
        <span className={styles.north}>N</span>
        <svg className={styles.needle} viewBox="0 0 10 24" shapeRendering="crispEdges">
          <polygon className={styles.tip} points="5,0 10,12 0,12" />
          <polygon className={styles.tail} points="0,12 10,12 5,24" />
        </svg>
      </div>
    </div>
  );
}
