"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, type ReactNode } from "react";
import { useReducedMotion, useSettingsStore } from "../state/settingsStore";
import { useUiStore } from "../state/uiStore";
import { useWorldStore } from "../state/worldStore";
import { initialAutoQuality, type QualityTier } from "./engine/quality";
import type { TimeOfDayName, TimeOfDayPreset } from "./environment/timeOfDay";
import type { WeatherName } from "./environment/weather";
import type { CharacterJointPose } from "./lab/characterJointPreview";
import type { CharacterExpression, CharacterPoseName } from "./player/poses";
import type { SnowboardPoseName } from "../games/snowboard/poses";
import type { SurfPoseName } from "../games/surf/poses";
import type { TerrainPoint } from "./terrain/islandDef";
import { WorldErrorBoundary } from "./WorldErrorBoundary";
import styles from "./WorldMount.module.css";

declare global {
  interface Window {
    __mwReady?: boolean;
  }
}

export type LabOptions = {
  model: string;
  diorama: boolean;
  cabinInterior?: boolean;
  island?: {
    overview: boolean;
    flightPreview?: number;
    atCabin: boolean;
    door?: "inside" | "outside";
    start?: TerrainPoint;
    initialYaw?: number;
    initialPitch?: number;
    /** Holds one weather in place of the cycle (10.4). */
    weather?: WeatherName;
  };
  terrain?: { overview: boolean; shore: boolean };
  view: number;
  grid: boolean;
  spin: boolean;
  perspective: boolean;
  atlasPreview: boolean;
  scaleOverride?: number;
  quality: QualityTier;
  inputPreview?: boolean;
  grade?: TimeOfDayPreset["lut"];
  timeOfDay?: TimeOfDayName;
  jointPose?: CharacterJointPose;
  pose?: CharacterPoseName;
  poseFrame?: number;
  expression?: CharacterExpression;
  snowboardPose?: SnowboardPoseName;
  /** The surfer and board (9.2b): a fixed frame, or playback when it is undefined, with or without the waterline. */
  surf?: { pose: SurfPoseName; frame?: number; water: boolean };
};

const WorldCanvas = dynamic(() => import("./WorldCanvas").then((module) => module.WorldCanvas), {
  ssr: false,
});

function supportsWebGL2() {
  try {
    const context = document.createElement("canvas").getContext("webgl2");
    if (!context) return false;
    context.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

export function WorldMount({ lab, cameraControls, touchControls, prompt, gameOverlay }: {
  lab?: LabOptions; cameraControls?: ReactNode; touchControls?: ReactNode; prompt?: ReactNode; gameOverlay?: ReactNode;
}) {
  const viewport = useRef<HTMLDivElement>(null);
  const status = useWorldStore((state) => state.status);
  const progress = useWorldStore((state) => lab ? state.progress : 0);
  const arrival = useWorldStore((state) => state.arrival);
  const mapping = useWorldStore((state) => Boolean(state.map));
  const game = useWorldStore((state) => state.game);
  const home = !lab;
  const reducedMotion = useReducedMotion();
  const lite = useSettingsStore((state) => home && state.lite);
  const active = !lite && (status === "loading" || status === "ready" || status === "lost");
  const interactive = home ? arrival === "landed" && !mapping && status === "ready" : !lab.island || arrival === "landed";
  const previewName = lab?.island ? "island" : lab?.diorama ? "diorama" : lab?.terrain ? "terrain" : lab?.model;

  useEffect(() => {
    if (!home) return;
    useWorldStore.getState().resetArrival();
    useUiStore.setState({ heroDismissed: false, heroLeaving: false });
  }, [home]);

  useEffect(() => {
    window.__mwReady = false;
    if (lite || (home && useSettingsStore.getState().lite)) return;
    let cancelIdle: (() => void) | undefined;

    function start() {
      if (home) {
        const settings = useSettingsStore.getState();
        if (settings.lite) return;
        useWorldStore.setState({ autoQuality: initialAutoQuality(window.matchMedia("(pointer: coarse)").matches) });
      }
      useWorldStore.setState({ status: supportsWebGL2() ? "loading" : "unsupported", progress: 0 });
    }

    // Let the prerendered hero paint before probing WebGL or requesting the scene.
    const frame = home ? window.requestAnimationFrame(() => {
      if (typeof window.requestIdleCallback === "function") {
        const idle = window.requestIdleCallback(start, { timeout: 1500 });
        cancelIdle = () => window.cancelIdleCallback(idle);
      } else {
        const timer = window.setTimeout(start, 0);
        cancelIdle = () => window.clearTimeout(timer);
      }
    }) : undefined;
    if (!home) start();

    return () => {
      if (frame !== undefined) window.cancelAnimationFrame(frame);
      cancelIdle?.();
      window.__mwReady = false;
      useWorldStore.setState({ status: "idle", progress: 0 });
    };
  }, [home, lite]);

  useEffect(() => {
    if (!home || !active) return;
    let restoreExplore = false;
    function setPanelCamera(panelOpen: boolean) {
      const { cameraMode, setCameraMode, map, game } = useWorldStore.getState();
      // The visitor's camera stays selected under a panel over the map or a game.
      if (panelOpen && cameraMode === "explore" && !game && !map) {
        restoreExplore = true;
        setCameraMode("diorama");
      } else if (!panelOpen && restoreExplore) {
        restoreExplore = false;
        setCameraMode("explore");
      }
    }

    setPanelCamera(Boolean(useUiStore.getState().panel));
    const unsubscribe = useUiStore.subscribe(({ panel }, previous) => {
      if (Boolean(panel) !== Boolean(previous.panel)) setPanelCamera(Boolean(panel));
    });
    return () => {
      unsubscribe();
      setPanelCamera(false);
    };
  }, [home, active]);

  useEffect(() => {
    if (!home) return;
    // The controls hide while a game runs, so focus returns to whichever of them started it.
    let opener: Element | null = null;
    return useWorldStore.subscribe(({ game }, previous) => {
      if (game && !previous.game) opener = document.activeElement;
      if (game || !previous.game) return;
      const target = opener;
      opener = null;
      window.requestAnimationFrame(() => {
        const active = document.activeElement;
        if ((!active || active === document.body) && target instanceof HTMLElement && target.isConnected) {
          target.focus({ preventScroll: true });
        }
      });
    });
  }, [home]);

  useEffect(() => {
    const container = viewport.current;
    if (!active || !container) return;

    function contextLost(event: Event) {
      event.preventDefault();
      window.__mwReady = false;
      useWorldStore.setState({ status: "lost", progress: 0 });
    }

    function contextRestored() {
      if (useWorldStore.getState().status === "lost") useWorldStore.setState({ status: "loading" });
    }

    // Keep the canvas mounted so Three can rebuild its resources on restoration.
    container.addEventListener("webglcontextlost", contextLost, true);
    container.addEventListener("webglcontextrestored", contextRestored, true);
    return () => {
      container.removeEventListener("webglcontextlost", contextLost, true);
      container.removeEventListener("webglcontextrestored", contextRestored, true);
    };
  }, [active]);

  if (lab && status === "unsupported") return <p className={styles.notice}>WebGL2 is unavailable.</p>;
  if (lab && status === "failed") return <p className={styles.notice}>Could not preview {previewName}.</p>;
  if (!active) return null;

  return (
    <div ref={viewport} className={styles.viewport} data-interactive={interactive || (home && arrival === "flight")}
      data-ready={home ? status === "ready" : undefined} data-reduced-motion={reducedMotion}>
      <WorldErrorBoundary>
        <WorldCanvas lab={lab} />
      </WorldErrorBoundary>
      {interactive && status === "ready" && (
        // Hidden rather than removed during a game, so focus can return to the prompt.
        <div className={styles.hud} hidden={Boolean(game)}>
          {prompt}
          {cameraControls}
          {touchControls}
        </div>
      )}
      {game && gameOverlay}
      {lab && (status === "loading" || status === "lost") && (
        <p className={styles.loading} role="status">
          {status === "lost" ? "Waiting for WebGL to recover…" : `Loading ${previewName}… ${progress}%`}
        </p>
      )}
    </div>
  );
}
