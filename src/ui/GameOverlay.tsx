"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { actionForKey, gameActionsFor, gameControls, gameInput, useGameStore, type GameAction } from "../state/gameStore";
import { useReducedMotion, useSettingsStore } from "../state/settingsStore";
import { useUiStore } from "../state/uiStore";
import { useWorldStore } from "../state/worldStore";
import styles from "./GameOverlay.module.css";
import panel from "./Panel.module.css";

const titles = { snowboard: "Snowboarding", surf: "Surfing" };
/** Touch buttons under each thumb. */
const thumbControls: Record<keyof typeof titles, readonly (readonly GameAction[])[]> = {
  snowboard: [["left", "right"], ["jump", "trick", "brake"]],
  surf: [["left", "right"], ["dive", "jump", "paddle"]],
};
/** Leaving a game: back where it started. */
const exits = { snowboard: "Back to the island", surf: "Back to the beach" };
/** Shows or hides the surf HUD bar while playing or paused. */
const hudKey = "h";

function toggleSurfHud() {
  const { surfHud, setSurfHud } = useSettingsStore.getState();
  setSurfHud(!surfHud);
}
/** How long a wave's score stays on screen after the ride ends. */
const waveCardMs = 3500;
/** Each game shows its first-run tip until the visitor has started once. */
const firstRunKeys = { snowboard: "my-world-snowboard-started", surf: "my-world-surf-started" };
const startedGames = new Set<keyof typeof titles>();

function showFirstRunTip(game: keyof typeof titles) {
  if (startedGames.has(game)) return false;
  try {
    return localStorage.getItem(firstRunKeys[game]) !== "1";
  } catch {
    return true;
  }
}

function rememberFirstRun(game: keyof typeof titles) {
  startedGames.add(game);
  try {
    localStorage.setItem(firstRunKeys[game], "1");
  } catch {
    // Keep the tip dismissible for this visit when storage is disabled.
  }
}

function runTime(elapsedMs: number) {
  const tenths = Math.floor(elapsedMs / 100);
  const seconds = Math.floor(tenths / 10) % 60;
  return `${Math.floor(tenths / 600)}:${String(seconds).padStart(2, "0")}.${tenths % 10}`;
}

/** True for a few seconds after `count` rises, and not again when the overlay remounts. */
function useFreshCount(count: number, ms: number) {
  const [expired, setExpired] = useState(count);
  useEffect(() => {
    if (!count) return;
    const timer = setTimeout(() => setExpired(count), ms);
    return () => clearTimeout(timer);
  }, [count, ms]);
  return count > expired;
}

function surfControlLabel(action: GameAction, riding: boolean, onFoot: boolean) {
  if (action === "jump") return "Pop up";
  if (action === "paddle") return riding ? "Pump" : onFoot ? "Walk" : "Paddle";
  return gameControls[action].label;
}

/** Surf actions that do something right now: Run only on foot, Duck-dive and Pop up only afloat, steering and Paddle always. */
function surfActionApplies(action: GameAction, riding: boolean, onFoot: boolean) {
  if (action === "run") return onFoot;
  if (action === "dive" || action === "jump") return !riding && !onFoot;
  return true;
}

type SurfState = { riding: boolean; onFoot: boolean; running: boolean };

function GameTouchControls({ game, surf }: { game: keyof typeof titles; surf: SurfState }) {
  const { riding, onFoot, running } = surf;
  // On the sand a Run toggle takes Duck-dive and Pop up's place above Walk, as the island's Run button does.
  const groups = game === "surf" && onFoot ? [["left", "right"], ["run", "paddle"]] as const : thumbControls[game];
  return (
    <div className={styles.touchControls} role="group" aria-label="Game touch controls" data-game={game}>
      {groups.map((actions) => (
        <div key={actions[0]} className={styles.thumbGroup}>
          {actions.map((action) => action === "run" ? (
            <button key={action} type="button" className={panel.close} data-action={action} aria-pressed={running}
              onClick={() => useGameStore.setState({ surfRun: !running })}>
              Run
            </button>
          ) : (
            <button key={action} type="button" className={panel.close} data-action={action}
              aria-keyshortcuts={gameControls[action].keys.join(" ")}
              disabled={game === "surf" && !surfActionApplies(action, riding, onFoot)}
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
              {game === "surf" ? surfControlLabel(action, riding, onFoot) : gameControls[action].label}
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
  const [firstRunTip] = useState(() => showFirstRunTip(game));
  const [surfTipOpen, setSurfTipOpen] = useState(true);
  const reducedMotion = useReducedMotion();
  const covered = useUiStore((state) => Boolean(state.panel || state.settingsOpen));
  const phase = useGameStore((state) => state.session?.phase);
  const seconds = useGameStore(({ session }) => session?.phase === "countdown" ? Math.ceil(session.remainingMs / 1000) : 0);
  const points = useGameStore((state) => state.session?.score.points ?? 0);
  const combo = useGameStore((state) => state.session?.score.combo ?? 0);
  const elapsedMs = useGameStore(({ session }) => session?.phase === "result" ? session.elapsedMs : null);
  const best = useGameStore((state) => state.best);
  const newRecord = useGameStore((state) => state.newRecord);
  const waveCount = useGameStore((state) => state.session?.waves.count ?? 0);
  const lastWave = useGameStore((state) => state.session?.waves.last ?? null);
  const sessionBest = useGameStore((state) => state.session?.waves.best ?? null);
  const showWave = useFreshCount(waveCount, waveCardMs);
  const surfMessage = useGameStore((state) => state.surfMessage);
  const surfPop = useGameStore((state) => state.surfPop);
  const riding = useGameStore((state) => state.surfRiding);
  const onFoot = useGameStore((state) => state.surfOnFoot);
  const running = useGameStore((state) => state.surfRun);
  const send = useGameStore((state) => state.send);
  const showHud = phase === "countdown" || phase === "playing";
  const focusStage = showHud ? "run" : phase;
  const time = elapsedMs === null ? null : runTime(elapsedMs);
  const recordLabel = newRecord ? "New record" : "Best score";
  const free = game === "surf";
  // A free ride can hide the bar, leaving only Pause on screen. Pause offers it back.
  const surfHud = useSettingsStore((state) => state.surfHud);
  const fullHud = !free || surfHud;
  // The tip stays up until it's dismissed or the first wave is caught.
  const surfTip = free && phase === "playing" && firstRunTip && surfTipOpen && !riding && waveCount === 0;
  useEffect(() => {
    if (free && firstRunTip && riding) rememberFirstRun(game);
  }, [free, firstRunTip, riding, game]);
  const exit = exits[game];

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
  }, [covered, focusStage, fullHud]);

  useEffect(() => {
    const listeners = new AbortController();
    const { signal } = listeners;
    const keySource = (event: KeyboardEvent) => `key:${event.code || event.key}`;

    function keyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
      const { panel, settingsOpen } = useUiStore.getState();
      if (panel || settingsOpen) return;
      const phase = useGameStore.getState().session?.phase;
      const target = event.target;
      if (event.key === "Escape" && phase) {
        event.preventDefault();
        if (event.repeat) return;
        // A closed portfolio panel may have returned focus to the menu trigger.
        if (target instanceof HTMLElement && !root.current?.contains(target)) target.blur();
        if (phase === "paused") send({ type: "resume" });
        else if (phase === "playing" || phase === "countdown") send({ type: "pause" });
        else send({ type: "leave" });
        return;
      }
      if (target instanceof Element && target !== document.body && !root.current?.contains(target)) return;
      if (game === "surf" && event.key.toLowerCase() === hudKey && (phase === "playing" || phase === "paused")) {
        event.preventDefault();
        if (!event.repeat) toggleSurfHud();
        return;
      }
      if (phase !== "playing" || (event.key === " " && target instanceof Element && target.closest("button"))) return;
      const action = actionForKey(event.key);
      if (!action || !(gameActionsFor[game] as readonly GameAction[]).includes(action)) return;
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
  }, [send, game]);

  const heading = phase === "paused" ? "Paused" : phase === "result" ? "Run complete" : title;
  const primary = phase === "intro" ? { event: "start", label: "Start run" } as const
    : phase === "paused" ? { event: "resume", label: "Resume" } as const
    : { event: "retry", label: "Retry" } as const;

  return (
    <div ref={root} hidden={covered} className={`${styles.overlay} ${panel.palette} ${showHud ? "" : panel.dither}`}>
      <div className="mw-sr" role="status" aria-atomic="true">
        {phase === "result" && `Run complete. Score ${points}. ${time ? `Time ${time}. ` : ""}${recordLabel} ${best}.`}
        {free && lastWave !== null && `Wave ${waveCount} scored ${lastWave} points.${newRecord ? " New record." : ""}`}
      </div>
      {showHud ? (
        <>
          <div className={styles.top}>
            {fullHud ? <div className={styles.hud} role="group" aria-label={free ? title : `${title} run`} tabIndex={-1} data-game-focus="">
              {free ? <>
                <span>{title}</span>
                <span>Best wave {sessionBest ?? "–"}</span>
                <span>Record {best ?? "–"}</span>
                <span className={styles.keys}>
                  {gameActionsFor[game].filter((action) => surfActionApplies(action, riding, onFoot))
                    .map((action) => `${surfControlLabel(action, riding, onFoot)} ${gameControls[action].hint}`).join(" · ")}
                </span>
              </> : <span>{seconds ? `Starting in ${seconds}` : `Score ${points}`}</span>}
              {phase === "playing" && combo > 0 && <span>{combo} combo</span>}
              <button type="button" className={panel.close} aria-keyshortcuts="Escape" onClick={() => send({ type: "pause" })}>
                Pause
              </button>
              {free && <button type="button" className={panel.close} onClick={() => send({ type: "leave" })}>{exit}</button>}
              {free && <button type="button" className={panel.close} aria-keyshortcuts="H" onClick={toggleSurfHud}>Hide HUD</button>}
              {free && <span className={styles.surfMessage} role="status" data-pop={surfPop}>{surfMessage}</span>}
            </div> : (
              <div className={styles.hud} role="group" aria-label={title} tabIndex={-1} data-game-focus="" data-compact="">
                <button type="button" className={panel.close} aria-keyshortcuts="Escape" onClick={() => send({ type: "pause" })}>
                  Pause
                </button>
                <span className="mw-sr" role="status">{surfMessage}</span>
              </div>
            )}
            {surfTip && (
              <aside className={styles.surfTip} aria-label="Surfing tip">
                <p>
                  Walk into the sea and paddle out. Hold Duck-dive as whitewater reaches you. In the lineup, face
                  the beach, paddle as a set wave arrives and Pop up when spray streams off the rails.
                </p>
                <button type="button" className={panel.close} onClick={() => {
                  rememberFirstRun(game);
                  setSurfTipOpen(false);
                }}>Got it</button>
              </aside>
            )}
            {free && showWave && lastWave !== null && (
              <div className={styles.waveCard} aria-hidden="true">
                <span>Wave score</span>
                <strong>{lastWave}</strong>
                {newRecord && <span className={styles.waveRecord}>New record</span>}
              </div>
            )}
          </div>
          {phase === "playing" && <GameTouchControls game={game} surf={{ riding, onFoot, running }} />}
        </>
      ) : (
        <section role="dialog" aria-labelledby={titleId} className={`${panel.panel} ${panel.compact} ${styles.card}`}
          data-motion={reducedMotion ? "reduce" : "full"}>
          <h2 id={titleId} className={panel.title}>{heading}</h2>
          {free && phase === "paused" && <p className={styles.trickHint}>
            Hold Duck-dive before the whitewater reaches you. At the lineup, turn toward the beach,
            paddle as a set approaches and tap Pop up as the wave lifts the board. On the wave, steer
            along the face. Hold Pump to climb, then release to drop and gain speed. Cut back into the breaking
            section to rebound off the foam for a turn and a cutback.
            <span className={styles.keyHint}> Press H to hide or show the HUD.</span>
          </p>}
          {phase === "intro" && <>
            <dl className={styles.controls} aria-label="Keyboard controls">
              {gameActionsFor[game].map((action) => (
                <div key={action}>
                  <dt>{gameControls[action].label}</dt>
                  <dd><kbd>{gameControls[action].hint}</kbd></dd>
                </div>
              ))}
            </dl>
            <p className={styles.touchHint}>Hold Left, Right or Brake. Tap Jump.</p>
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
                if (primary.event === "start" && firstRunTip) rememberFirstRun(game);
                send({ type: primary.event });
              }}>
              {primary.label}
            </button>
            <button type="button" className={panel.close} onClick={() => send({ type: "leave" })}>{exit}</button>
            {free && phase === "paused" && (
              <button type="button" className={panel.close} aria-keyshortcuts="H" onClick={toggleSurfHud}>
                {surfHud ? "Hide HUD" : "Show HUD"}
              </button>
            )}
          </div>
        </section>
      )}
    </div>
  );
}

export function GameOverlay() {
  const game = useGameStore((state) => state.session?.game);
  const loadingSurf = useWorldStore((state) => state.game === "surf");
  const covered = useUiStore((state) => Boolean(state.panel || state.settingsOpen));
  if (game) return <ActiveGameOverlay key={game} game={game} />;
  return loadingSurf && <div hidden={covered} className={`${styles.overlay} ${panel.palette}`}>
    <div className={styles.hud}>
      <span role="status">Getting the board…</span>
      <button type="button" className={panel.close} onClick={() => useWorldStore.getState().endGame()}>{exits.surf}</button>
    </div>
  </div>;
}
