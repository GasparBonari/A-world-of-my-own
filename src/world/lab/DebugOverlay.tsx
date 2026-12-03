"use client";

import { Html } from "@react-three/drei";
import { addAfterEffect, useThree } from "@react-three/fiber";
import { useLayoutEffect, useRef, type RefObject } from "react";
import { usePlayerStore } from "../../state/playerStore";
import type { InputIntent } from "../engine/inputIntent";
import styles from "./DebugOverlay.module.css";

function formatAxis(axis: number) {
  return (Math.round(axis * 100) / 100).toFixed(2);
}

export function DebugOverlay({ inputListenerRef }: { inputListenerRef?: RefObject<((intent: InputIntent) => void) | null> }) {
  const gl = useThree((state) => state.gl);
  const readout = useRef<HTMLParagraphElement>(null);
  const inputReadout = useRef<HTMLParagraphElement>(null);
  const playerReadout = useRef<HTMLParagraphElement>(null);

  useLayoutEffect(() => {
    if (!inputListenerRef) return;
    let interactions = 0;
    let cancels = 0;

    inputListenerRef.current = ({ move, run, interact, cancel }) => {
      interactions += Number(interact);
      cancels += Number(cancel);
      const text = `Move X ${formatAxis(move.x)} Z ${formatAxis(move.z)} · Run ${run ? "on" : "off"} · Interact ${interactions} · Esc ${cancels}`;
      if (inputReadout.current && inputReadout.current.textContent !== text) {
        inputReadout.current.textContent = text;
      }
      const { position: { x, y, z }, state } = usePlayerStore.getState();
      const player = `Player X ${formatAxis(x)} Y ${formatAxis(y)} Z ${formatAxis(z)} · ${state}`;
      if (playerReadout.current && playerReadout.current.textContent !== player) {
        playerReadout.current.textContent = player;
      }
    };
    return () => {
      inputListenerRef.current = null;
    };
  }, [inputListenerRef]);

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
      {inputListenerRef && (
        <div className={styles.inputReadout}>
          <p className={styles.readout} ref={inputReadout} />
          <p className={styles.readout} ref={playerReadout} />
        </div>
      )}
    </Html>
  );
}
