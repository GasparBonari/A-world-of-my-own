"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useInteractionStore } from "../state/interactionStore";
import { usePlayerStore } from "../state/playerStore";
import { useReducedMotion, useSettingsStore, type CameraMode } from "../state/settingsStore";
import { useWorldStore } from "../state/worldStore";
import styles from "./ControlsHint.module.css";

type Control = { keys: readonly string[]; label: string; alternatives?: boolean };

const move: Control = { keys: ["WASD", "arrows"], label: "Move", alternatives: true };
const run: Control = { keys: ["Shift"], label: "Run" };
// Interact is Enter, never E: E rotates the view.
const interact: Control = { keys: ["Enter"], label: "Interact" };
const switchCamera: Control = { keys: ["V"], label: "Camera" };

export const keyboardControls: Record<CameraMode, readonly Control[]> = {
  diorama: [move, run, interact, { keys: ["Q", "E"], label: "Rotate" }, switchCamera],
  explore: [move, run, interact, { keys: ["Drag"], label: "Look around" }, { keys: ["Wheel"], label: "Zoom" }, switchCamera],
};

export const touchControls: Record<CameraMode, string> = {
  diorama: "Stick to move · Interact button near objects · Twist to rotate",
  explore: "Stick to move · Interact button near objects · Drag the right side to look around",
};

const coarseQuery = "(pointer: coarse)";

function subscribeToPointer(callback: () => void) {
  const media = window.matchMedia(coarseQuery);
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

export function useCoarsePointer() {
  return useSyncExternalStore(subscribeToPointer, () => window.matchMedia(coarseQuery).matches, () => false);
}

export function ControlList({ controls }: { controls: readonly Control[] }) {
  return (
    <ul className={styles.list}>
      {controls.map(({ keys, label, alternatives }) => (
        <li key={label} className={styles.item}>
          <span className={styles.keys}>
            {keys.map((key, index) => (
              <span key={key}>{index > 0 && (alternatives ? " / " : " ")}<kbd>{key}</kbd></span>
            ))}
          </span>
          {label}
        </li>
      ))}
    </ul>
  );
}

const showDelay = 300;
const fadeTime = 250;
const movingFor = 4000;
const shownFor = 15_000;
const tick = 250;

function Hint() {
  const cameraMode = useWorldStore((state) => state.cameraMode);
  const prompt = useInteractionStore((state) => state.focused !== null);
  const coarse = useCoarsePointer();
  const reducedMotion = useReducedMotion();
  const [stage, setStage] = useState<"waiting" | "shown" | "leaving">("waiting");

  useEffect(() => {
    if (stage === "waiting") {
      const timer = window.setTimeout(() => setStage("shown"), showDelay);
      return () => window.clearTimeout(timer);
    }
    if (stage !== "leaving") return;
    const timer = window.setTimeout(() => useSettingsStore.getState().setControlsSeen(), reducedMotion ? 0 : fadeTime);
    return () => window.clearTimeout(timer);
  }, [stage, reducedMotion]);

  useEffect(() => {
    if (stage !== "shown") return;
    let moving = 0;
    let shown = 0;
    // Sampling the player store a few times a second keeps the count out of the render loop.
    const timer = window.setInterval(() => {
      const { state } = usePlayerStore.getState();
      if (state === "walk" || state === "run") moving += tick;
      shown += tick;
      if (moving >= movingFor || shown >= shownFor) setStage("leaving");
    }, tick);
    return () => window.clearInterval(timer);
  }, [stage]);

  return (
    <section className={styles.hint} aria-label="Controls" data-mw="hint" data-shown={stage === "shown" && !prompt}
      data-reduced-motion={reducedMotion}>
      {coarse ? <p className={styles.touch}>{touchControls[cameraMode]}</p> : <ControlList controls={keyboardControls[cameraMode]} />}
      <p className="mw-sr">The portfolio is inside the cabin, and the menu opens every section.</p>
      <button type="button" className={styles.close} aria-label="Hide controls" onClick={() => {
        document.getElementById("main")?.focus();
        setStage("leaving");
      }}>
        <span aria-hidden="true">×</span>
      </button>
    </section>
  );
}

/** After the first landing, the controls for the current camera and pointer, until the visitor has seen them once. */
export function ControlsHint() {
  const landed = useWorldStore((state) => state.status === "ready" && state.arrival === "landed");
  const hidden = useSettingsStore((state) => state.controlsSeen || state.lite);
  return landed && !hidden ? <Hint /> : null;
}
