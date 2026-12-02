"use client";

import { Html } from "@react-three/drei";
import { addAfterEffect, useThree } from "@react-three/fiber";
import { useLayoutEffect, useRef } from "react";
import styles from "./DebugOverlay.module.css";

export function DebugOverlay() {
  const gl = useThree((state) => state.gl);
  const readout = useRef<HTMLParagraphElement>(null);

  useLayoutEffect(() => {
    let startFrame = gl.info.render.frame;
    let startTime = performance.now();

    return addAfterEffect((time) => {
      const { frame, calls, triangles } = gl.info.render;
      const elapsed = time - startTime;
      if (!readout.current || frame === startFrame) return;
      if (readout.current.textContent && elapsed < 250) return;

      const fps = elapsed >= 250 ? Math.round(((frame - startFrame) * 1000) / elapsed) : "—";
      readout.current.textContent = `${fps} FPS · ${calls} draw calls · ${triangles} triangles`;
      startFrame = frame;
      startTime = time;
    });
  }, [gl]);

  return (
    <Html fullscreen className={styles.overlay}>
      <p className={styles.readout} ref={readout} />
    </Html>
  );
}
