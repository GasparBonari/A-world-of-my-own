"use client";

import { useEffect, useId, useLayoutEffect, useRef } from "react";
import { actionForKey, gameActions, gameControls, gameInput, useGameStore } from "../state/gameStore";
import { useReducedMotion } from "../state/settingsStore";
import { useUiStore } from "../state/uiStore";
import styles from "./GameOverlay.module.css";
import panel from "./Panel.module.css";

const titles = { snowboard: "Snowboarding", surf: "Surfing" };
const ridingActions = gameActions.filter((action) => action !== "trick");

function GameTouchControls({ actions }: { actions: readonly (typeof gameActions)[number][] }) {
  return (
    <div className={styles.touchControls} role="group" aria-label="Game touch controls">
      {actions.map((action) => (
        <button key={action} type="button" className={panel.close} aria-keyshortcuts={gameControls[action].keys.join(" ")}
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
  );
}

function ActiveGameOverlay({ game }: { game: keyof typeof titles }) {
  const title = titles[game];
  const scoring = game !== "snowboard";
  const actions = scoring ? gameActions : ridingActions;
  const root = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const reducedMotion = useReducedMotion();
  const covered = useUiStore((state) => Boolean(state.panel || state.settingsOpen));
  const phase = useGameStore((state) => state.session?.phase);
  const seconds = useGameStore(({ session }) => session?.phase === "countdown" ? Math.ceil(session.remainingMs / 1000) : 0);
  const points = useGameStore((state) => state.session?.score.points ?? 0);
  const combo = useGameStore((state) => state.session?.score.combo ?? 0);
  const best = useGameStore((state) => state.best);
  const newRecord = useGameStore((state) => state.newRecord);
  const send = useGameStore((state) => state.send);
  const showHud = phase === "countdown" || phase === "playing";
  const focusStage = showHud ? "run" : phase;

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
        {phase === "result" && (scoring
          ? `Run complete. Score ${points}. ${newRecord ? "New record" : "Best score"} ${best}.`
          : "Run complete.")}
      </div>
      {showHud ? (
        <>
          <div className={styles.hud} role="group" aria-label={`${title} run`} tabIndex={-1} data-game-focus="">
            {(seconds > 0 || scoring) && <span>{seconds ? `Starting in ${seconds}` : `Score ${points}`}</span>}
            {phase === "playing" && combo > 1 && <span>{combo} combo</span>}
            <button type="button" className={panel.close} aria-keyshortcuts="Escape" onClick={() => send({ type: "pause" })}>
              Pause
            </button>
          </div>
          {phase === "playing" && <GameTouchControls actions={actions} />}
        </>
      ) : (
        <section role="dialog" aria-labelledby={titleId} className={`${panel.panel} ${panel.compact} ${styles.card}`}
          data-motion={reducedMotion ? "reduce" : "full"}>
          <h2 id={titleId} className={panel.title}>{heading}</h2>
          {phase === "intro" && <>
            <dl className={styles.controls} aria-label="Keyboard controls">
              {actions.map((action) => (
                <div key={action}>
                  <dt>{gameControls[action].label}</dt>
                  <dd><kbd>{gameControls[action].hint}</kbd></dd>
                </div>
              ))}
            </dl>
            <p className={styles.touchHint}>Hold Left, Right or Brake. {scoring ? "Tap Jump or Trick." : "Tap Jump."}</p>
          </>}
          {phase === "result" && scoring && (
            <dl className={styles.result}>
              <div><dt>Score</dt><dd>{points}</dd></div>
              <div><dt>{newRecord ? "New record" : "Best score"}</dt><dd>{best}</dd></div>
            </dl>
          )}
          <div className={styles.actions}>
            <button type="button" className={`${panel.close} ${styles.primary}`} data-game-focus=""
              onClick={() => send({ type: primary.event })}>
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
