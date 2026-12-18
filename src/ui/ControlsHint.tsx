"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useInteractionStore } from "../state/interactionStore";
import { usePlayerStore } from "../state/playerStore";
import { useReducedMotion, useSettingsStore, type CameraMode } from "../state/settingsStore";
import { useUiStore } from "../state/uiStore";
import { useWorldStore } from "../state/worldStore";
import styles from "./ControlsHint.module.css";

type Control = { keys: readonly string[]; label: string; alternatives?: boolean; directional?: boolean };

const move: Control = { keys: ["WASD", "arrows"], label: "Move", alternatives: true };
const run: Control = { keys: ["Shift"], label: "Run" };
// Interact is Enter, never E: E rotates the view.
const interact: Control = { keys: ["Enter"], label: "Interact" };
const switchCamera: Control = { keys: ["V"], label: "Switch camera" };
const map: Control = { keys: ["M"], label: "Map" };

export const keyboardControls: Record<CameraMode, readonly Control[]> = {
  diorama: [move, run, interact, { keys: ["Q", "E"], label: "Rotate" }, switchCamera, map],
  explore: [move, run, interact, { keys: ["Drag"], label: "Look around" }, { keys: ["Wheel"], label: "Zoom" }, switchCamera, map],
};

export const touchControls: Record<CameraMode, string> = {
  diorama: "Stick to move · Interact button near objects · Twist to rotate",
  explore: "Stick to move · Interact button near objects · Drag the right side to look around",
};

const moveKeycaps: Control = { keys: ["W", "A", "S", "D"], label: move.label, directional: true };
const arrivalControls: Record<CameraMode, readonly Control[]> = {
  diorama: [moveKeycaps, interact, { keys: ["Q", "E"], label: "Rotate" }, switchCamera],
  explore: [moveKeycaps, interact, { keys: ["Drag"], label: "Look around" }, switchCamera],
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
      {controls.map(({ keys, label, alternatives, directional }) => (
        <li key={label} className={styles.item}>
          {directional ? (
            <>
              <span className="mw-sr">W, A, S, D or arrow keys</span>
              <span className={`${styles.keys} ${styles.directional}`} aria-hidden="true">
                {keys.map((key) => <kbd key={key}>{key}</kbd>)}
              </span>
            </>
          ) : (
            <span className={styles.keys}>
              {keys.map((key, index) => (
                <span key={key}>{index > 0 && (alternatives ? " / " : " ")}<kbd>{key}</kbd></span>
              ))}
            </span>
          )}
          {label}
        </li>
      ))}
    </ul>
  );
}

const showDelay = 300;
const fadeTime = 250;
const movingFor = 4000;
const shownFor = 8000;
const tick = 250;

function Hint() {
  const cameraMode = useWorldStore((state) => state.cameraMode);
  const ready = useWorldStore((state) => state.status === "ready" && !state.game && !state.map);
  const lite = useSettingsStore((state) => state.lite);
  const covered = useUiStore((state) => Boolean(state.panel) || state.settingsOpen);
  const prompt = useInteractionStore((state) => state.focused !== null);
  const coarse = useCoarsePointer();
  const reducedMotion = useReducedMotion();
  const close = useRef<HTMLButtonElement>(null);
  const [stage, setStage] = useState<"waiting" | "shown" | "leaving" | "done">("waiting");
  const available = ready && !lite && !covered && !prompt;
  const visible = stage === "shown" && available;

  const dismiss = useCallback(() => {
    if (document.activeElement === close.current) document.getElementById("main")?.focus();
    setStage("leaving");
  }, []);

  useEffect(() => {
    if (stage === "waiting" && available) {
      const timer = window.setTimeout(() => setStage("shown"), showDelay);
      return () => window.clearTimeout(timer);
    }
    if (stage !== "leaving") return;
    const timer = window.setTimeout(() => setStage("done"), reducedMotion ? 0 : fadeTime);
    return () => window.clearTimeout(timer);
  }, [stage, reducedMotion, available]);

  useEffect(() => {
    if (stage !== "shown") return;
    const timer = window.setTimeout(dismiss, shownFor);
    let moving = 0;
    // Sampling the player store a few times a second keeps the count out of the render loop.
    const movement = window.setInterval(() => {
      const { state } = usePlayerStore.getState();
      if (state === "walk" || state === "run") moving += tick;
      if (moving >= movingFor) dismiss();
    }, tick);
    return () => {
      window.clearTimeout(timer);
      window.clearInterval(movement);
    };
  }, [stage, dismiss]);

  if (stage === "done") return null;

  return (
    <section className={styles.hint} aria-label="Controls" data-mw="hint" data-shown={visible} inert={!visible}
      data-reduced-motion={reducedMotion}>
      {coarse ? <p className={styles.touch}>{touchControls[cameraMode]}</p> : <ControlList controls={arrivalControls[cameraMode]} />}
      <p className="mw-sr">The portfolio is inside the cabin, and the menu opens every section.</p>
      <button type="button" className={styles.close} ref={close} aria-label="Hide controls" onClick={dismiss}>
        <span aria-hidden="true">×</span>
      </button>
    </section>
  );
}

/** Each arrival gets one hint. Reloading the scene after landing keeps the same hint state. */
export function ControlsHint() {
  const landed = useWorldStore((state) => state.arrival === "landed");
  return landed ? <Hint /> : null;
}
