"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { actionForKey, gameActions, gameControls, gameInput, useGameStore } from "../state/gameStore";
import { useReducedMotion } from "../state/settingsStore";
import { useUiStore } from "../state/uiStore";
import styles from "./GameOverlay.module.css";
import panel from "./Panel.module.css";

const titles = { snowboard: "Snowboarding", surf: "Surfing" };
const thumbControls = [["left", "right"], ["jump", "trick", "brake"]] as const;
const firstRunKey = "my-world-snowboard-started";
let startedSnowboarding = false;

function showSnowboardTip() {
  if (startedSnowboarding) return false;
  try {
    return localStorage.getItem(firstRunKey) !== "1";
  } catch {
    return true;
  }
}

function rememberSnowboardStart() {
  startedSnowboarding = true;
  try {
    localStorage.setItem(firstRunKey, "1");
  } catch {
    // Keep the tip dismissible for this visit when storage is disabled.
  }
}

function runTime(elapsedMs: number) {
  const tenths = Math.floor(elapsedMs / 100);
  const seconds = Math.floor(tenths / 10) % 60;
  return `${Math.floor(tenths / 600)}:${String(seconds).padStart(2, "0")}.${tenths % 10}`;
}

function GameTouchControls() {
  return (
    <div className={styles.touchControls} role="group" aria-label="Game touch controls">
      {thumbControls.map((actions) => (
        <div key={actions[0]} className={styles.thumbGroup}>
          {actions.map((action) => (
            <button key={action} type="button" className={panel.close} data-action={action}
              aria-keyshortcuts={gameControls[action].keys.join(" ")}
              onPointerDown={(event) => {
                if (event.button !== 0) return;
                event.currentTarget.setPointerCapture(event.pointerId);
                gameInput.press(action, `touch:${event.pointerId}`);
              }}
              onLostPointerCapture={(event) => { gameInput.release(`touch:${event.pointerId}`); }}
              onClick={(event) => {
                // Assistive technology can activate a button without a pointer.
                if (event.detail !== 0) return;
                gameInput.press(action, "activate");
                gameInput.release("activate");
              }}>
              {gameControls[action].label}
            </button>
          ))}
        </div>
      ))}
    </div>
  );
}

function ActiveGameOverlay({ game }: { game: keyof typeof titles }) {
  const title = titles[game];
  const root = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const [firstRunTip] = useState(() => game === "snowboard" && showSnowboardTip());
  const reducedMotion = useReducedMotion();
  const covered = useUiStore((state) => Boolean(state.panel || state.settingsOpen));
  const phase = useGameStore((state) => state.session?.phase);
  const seconds = useGameStore(({ session }) => session?.phase === "countdown" ? Math.ceil(session.remainingMs / 1000) : 0);
  const points = useGameStore((state) => state.session?.score.points ?? 0);
  const combo = useGameStore((state) => state.session?.score.combo ?? 0);
  const elapsedMs = useGameStore(({ session }) => session?.phase === "result" ? session.elapsedMs : null);
  const best = useGameStore((state) => state.best);
  const newRecord = useGameStore((state) => state.newRecord);
  const send = useGameStore((state) => state.send);
  const showHud = phase === "countdown" || phase === "playing";
  const focusStage = showHud ? "run" : phase;
  const time = elapsedMs === null ? null : runTime(elapsedMs);
  const recordLabel = newRecord ? "New record" : "Best score";

  useLayoutEffect(() => {
    const overlay = root.current;
    const opener = document.activeElement;
    overlay?.querySelector<HTMLElement>("[data-game-focus]")?.focus({ preventScroll: true });
    return () => {
      const active = document.activeElement;
      if ((active === document.body || overlay?.contains(active)) && opener instanceof HTMLElement && opener.isConnected) {
        opener.focus({ preventScroll: true });
      }
    };
  }, []);

  useLayoutEffect(() => {
    const overlay = root.current;
    const active = document.activeElement;
    if (!covered && (active === document.body || overlay?.contains(active))) {
      overlay?.querySelector<HTMLElement>("[data-game-focus]")?.focus({ preventScroll: true });
    }
  }, [covered, focusStage]);

  useEffect(() => {
    const listeners = new AbortController();
    const { signal } = listeners;
    const keySource = (event: KeyboardEvent) => `key:${event.code || event.key}`;

    function keyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
      const { panel, settingsOpen } = useUiStore.getState();
      const target = event.target;
      if (panel || settingsOpen || (target instanceof Element && target !== document.body && !root.current?.contains(target))) return;
      const phase = useGameStore.getState().session?.phase;
      if (event.key === "Escape" && phase) {
        event.preventDefault();
        if (event.repeat) return;
        if (phase === "paused") send({ type: "resume" });
        else if (phase === "playing" || phase === "countdown") send({ type: "pause" });
        else send({ type: "leave" });
        return;
      }
      if (phase !== "playing" || (event.key === " " && target instanceof Element && target.closest("button"))) return;
      const action = actionForKey(event.key);
      if (!action) return;
      event.preventDefault();
      if (!event.repeat) gameInput.press(action, keySource(event));
    }

    window.addEventListener("keydown", keyDown, { signal });
    window.addEventListener("keyup", (event) => { gameInput.release(keySource(event)); }, { signal });
    window.addEventListener("blur", gameInput.clear, { signal });
    document.addEventListener("visibilitychange", () => { if (document.hidden) gameInput.clear(); }, { signal });
    return () => {
      listeners.abort();
      gameInput.clear();
    };
  }, [send]);

  const heading = phase === "paused" ? "Paused" : phase === "result" ? "Run complete" : title;
  const primary = phase === "intro" ? { event: "start", label: "Start run" } as const
    : phase === "paused" ? { event: "resume", label: "Resume" } as const
    : { event: "retry", label: "Retry" } as const;

  return (
    <div ref={root} hidden={covered} className={`${styles.overlay} ${panel.palette} ${showHud ? "" : panel.dither}`}>
      <div className="mw-sr" role="status" aria-atomic="true">
        {phase === "result" && `Run complete. Score ${points}. ${time ? `Time ${time}. ` : ""}${recordLabel} ${best}.`}
      </div>
      {showHud ? (
        <>
          <div className={styles.hud} role="group" aria-label={`${title} run`} tabIndex={-1} data-game-focus="">
            <span>{seconds ? `Starting in ${seconds}` : `Score ${points}`}</span>
            {phase === "playing" && combo > 0 && <span>{combo} combo</span>}
            <button type="button" className={panel.close} aria-keyshortcuts="Escape" onClick={() => send({ type: "pause" })}>
              Pause
            </button>
          </div>
          {phase === "playing" && <GameTouchControls />}
        </>
      ) : (
        <section role="dialog" aria-labelledby={titleId} className={`${panel.panel} ${panel.compact} ${styles.card}`}
          data-motion={reducedMotion ? "reduce" : "full"}>
          <h2 id={titleId} className={panel.title}>{heading}</h2>
          {phase === "intro" && <>
            <dl className={styles.controls} aria-label="Keyboard controls">
              {gameActions.map((action) => (
                <div key={action}>
                  <dt>{gameControls[action].label}</dt>
                  <dd><kbd>{gameControls[action].hint}</kbd></dd>
                </div>
              ))}
            </dl>
            <p className={styles.touchHint}>Hold Left, Right or Brake. Tap Jump{game === "surf" ? " or Trick" : ""}.</p>
            {game === "snowboard" && <p className={styles.trickHint}>
              Hold Trick in the air to grab, or steer and tap Trick to spin. Release Trick before landing to avoid a fall.
              Cross painted lanes and collect gold diamonds for points.
            </p>}
            {firstRunTip && <p className={styles.firstRunTip}>
              The middle of the slope stays clear of trees and rocks while you get a feel for steering.
            </p>}
          </>}
          {phase === "result" && (
            <dl className={styles.result}>
              <div><dt>Score</dt><dd>{points}</dd></div>
              {time && <div><dt>Time</dt><dd>{time}</dd></div>}
              <div><dt>{recordLabel}</dt><dd>{best}</dd></div>
            </dl>
          )}
          <div className={styles.actions}>
            <button type="button" className={`${panel.close} ${styles.primary}`} data-game-focus=""
              onClick={() => {
                if (game === "snowboard" && primary.event === "start" && firstRunTip) rememberSnowboardStart();
                send({ type: primary.event });
              }}>
              {primary.label}
            </button>
            <button type="button" className={panel.close} onClick={() => send({ type: "leave" })}>Back to the island</button>
          </div>
        </section>
      )}
    </div>
  );
}

export function GameOverlay() {
  const game = useGameStore((state) => state.session?.game);
  return game ? <ActiveGameOverlay key={game} game={game} /> : null;
}
