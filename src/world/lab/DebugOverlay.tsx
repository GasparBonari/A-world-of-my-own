"use client";

import { Html } from "@react-three/drei";
import { addAfterEffect, useThree } from "@react-three/fiber";
import { useLayoutEffect, useRef } from "react";
import { Vector3 } from "three";
import { bindInput } from "../engine/input";
import styles from "./DebugOverlay.module.css";

function formatAxis(axis: number) {
  return (Math.round(axis * 100) / 100).toFixed(2);
}

export function DebugOverlay({ inputPreview }: { inputPreview?: boolean }) {
  const gl = useThree((state) => state.gl);
  const camera = useThree((state) => state.camera);
  const readout = useRef<HTMLParagraphElement>(null);
  const inputReadout = useRef<HTMLParagraphElement>(null);

  useLayoutEffect(() => {
    if (!inputPreview) return;
    const input = bindInput();
    const forward = new Vector3();
    let interactions = 0;
    let cancels = 0;

    const unsubscribe = addAfterEffect(() => {
      const { move, run, interact, cancel } = input.read(camera.getWorldDirection(forward));
      interactions += Number(interact);
      cancels += Number(cancel);
      const text = `Move X ${formatAxis(move.x)} Z ${formatAxis(move.z)} · Run ${run ? "on" : "off"} · Interact ${interactions} · Esc ${cancels}`;
      if (inputReadout.current && inputReadout.current.textContent !== text) {
        inputReadout.current.textContent = text;
      }
    });
    return () => {
      unsubscribe();
      input.dispose();
    };
  }, [camera, inputPreview]);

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
      {inputPreview && (
        <div>
          <p className={`${styles.readout} ${styles.inputReadout}`} ref={inputReadout} />
        </div>
      )}
    </Html>
  );
}
