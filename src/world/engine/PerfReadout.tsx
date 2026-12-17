"use client";

import type { addAfterEffect, useThree } from "@react-three/fiber";
import { useLayoutEffect } from "react";
import { useWorldStore } from "../../state/worldStore";
import { createFrameWindow } from "./frameStats";
import type { QualityTier } from "./quality";
import styles from "./PerfReadout.module.css";

export type PerfFiber = { useThree: typeof useThree; addAfterEffect: typeof addAfterEffect };

/**
 * `/?stats`: a frame readout for checking the budgets on real devices against
 * the production export (`npm run preview`). It loads only with `?stats` and
 * takes R3F from its props: importing it would make Turbopack split three.js
 * into a shared chunk, costing every visitor ~4 KB gzipped (D107).
 */
export function PerfReadout({ quality, mode, fiber }: { quality: QualityTier; mode: "paused" | "live" | "still"; fiber: PerfFiber }) {
  const { useThree, addAfterEffect } = fiber;
  const gl = useThree((state) => state.gl);

  useLayoutEffect(() => {
    // A plain element, not <output>, so screen readers aren't sent every update.
    const readout = document.createElement("div");
    readout.className = styles.readout;
    readout.textContent = mode === "paused" ? "0 fps · paused" : "Waiting for first frame";
    document.body.append(readout);
    const frames = createFrameWindow();
    let previousFrame = gl.info.render.frame;
    const resetWhenHidden = () => frames.reset();
    document.addEventListener("visibilitychange", resetWhenHidden);

    function showFrame(rate: string, duration: string) {
      const { calls, triangles } = gl.info.render;
      const { cameraMode, game, map, overviewInset } = useWorldStore.getState();
      readout.style.insetBlockEnd = overviewInset.bottom ? `${overviewInset.bottom + 8}px` : "";
      const { width, height } = gl.domElement;
      readout.textContent = [
        rate,
        duration,
        `${calls} draws`,
        `${triangles.toLocaleString("en")} tris`,
        `${quality} · ${game ?? (map ? "map" : cameraMode)}`,
        `${width}×${height} @${devicePixelRatio}x`,
      ].join(" · ");
    }

    if (mode === "still" && previousFrame) showFrame("0 fps", "still frame");
    const unsubscribe = addAfterEffect((time) => {
      const { frame } = gl.info.render;
      if (mode === "paused" || frame === previousFrame) return;
      previousFrame = frame;
      if (mode === "still") {
        showFrame("0 fps", "still frame");
        return;
      }
      const summary = frames.frame(time);
      if (summary) showFrame(`${Math.round(summary.fps)} fps`, `worst ${Math.round(summary.worstMs)} ms`);
    });
    return () => {
      unsubscribe();
      document.removeEventListener("visibilitychange", resetWhenHidden);
      readout.remove();
    };
  }, [gl, mode, quality, addAfterEffect]);

  return null;
}
