"use client";

import { Html } from "@react-three/drei";
import { addAfterEffect, useThree } from "@react-three/fiber";
import { useLayoutEffect, useRef } from "react";
import styles from "./DebugOverlay.module.css";

export function DebugOverlay() {
  const gl = useThree((state) => state.gl);
  const readout = useRef<HTMLParagraphElement>(null);

  useLayoutEffect(() => {
    let previousFrame = gl.info.render.frame;
    let frames = 0;
    let startTime = performance.now();

    return addAfterEffect((time) => {
      const { frame, calls, triangles } = gl.info.render;
      const elapsed = time - startTime;
      if (!readout.current || frame === previousFrame) return;
      previousFrame = frame;
      frames++;
      if (readout.current.textContent && elapsed < 250) return;

      const fps = elapsed >= 250 ? Math.round((frames * 1000) / elapsed) : "—";
      readout.current.textContent = `${fps} FPS · ${calls} draw calls · ${triangles} triangles`;
      frames = 0;
      startTime = time;
    });
  }, [gl]);

  return (
    <Html
      fullscreen
      calculatePosition={(_, __, { width, height }) => [width / 2, height / 2]}
      className={styles.overlay}
    >
      <p className={styles.readout} ref={readout} />
    </Html>
  );
}
