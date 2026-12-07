"use client";

import { addAfterEffect, useThree } from "@react-three/fiber";
import { useLayoutEffect } from "react";
import { useWorldStore } from "../../state/worldStore";
import { createFrameWindow } from "./frameStats";
import type { QualityTier } from "./quality";
import styles from "./PerfReadout.module.css";

/**
 * `/?stats`: a frame readout for checking the budgets on real devices against
 * the production export (`npm run preview`). A static import: a lazy chunk
 * made Turbopack split three.js into a shared chunk, costing ~4 KB gzipped.
 */
export function PerfReadout({ quality }: { quality: QualityTier }) {
  const gl = useThree((state) => state.gl);

  useLayoutEffect(() => {
    // A plain element, not <output>, so screen readers aren't sent every update.
    const readout = document.createElement("div");
    readout.className = styles.readout;
    readout.textContent = "Waiting for frames: dismiss the hero to start";
    document.body.append(readout);
    const frames = createFrameWindow();
    let previousFrame = gl.info.render.frame;
    const resetWhenHidden = () => frames.reset();
    document.addEventListener("visibilitychange", resetWhenHidden);

    const unsubscribe = addAfterEffect((time) => {
      const { frame, calls, triangles } = gl.info.render;
      if (frame === previousFrame) return;
      previousFrame = frame;
      const summary = frames.frame(time);
      if (!summary) return;
      const { cameraMode } = useWorldStore.getState();
      const { width, height } = gl.domElement;
      readout.textContent = [
        `${Math.round(summary.fps)} fps`,
        `worst ${Math.round(summary.worstMs)} ms`,
        `${calls} draws`,
        `${triangles.toLocaleString("en")} tris`,
        `${quality} · ${cameraMode}`,
        `${width}×${height} @${devicePixelRatio}x`,
      ].join(" · ");
    });
    return () => {
      unsubscribe();
      document.removeEventListener("visibilitychange", resetWhenHidden);
      readout.remove();
    };
  }, [gl, quality]);

  return null;
}
