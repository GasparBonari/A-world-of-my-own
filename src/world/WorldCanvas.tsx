"use client";

import { addAfterEffect, Canvas, useFrame, useThree } from "@react-three/fiber";
import { useProgress } from "@react-three/drei/core/Progress";
import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { useReducedMotion, useSettingsStore } from "../state/settingsStore";
import { useUiStore } from "../state/uiStore";
import { useWorldStore } from "../state/worldStore";
import { dimetric, dioramaFar, overviewFar, yawForView } from "./engine/cameraPresets";
import type { InputIntent } from "./engine/inputIntent";
import { IslandCanvas } from "./engine/IslandCanvas";
import { PixelPipeline } from "./engine/PixelPipeline";
import { nextAutoQuality, type QualityTier } from "./engine/quality";
import { islandExploreFar } from "./environment/timeOfDay";
import { gameKit } from "./gameKit";
import { IslandScene } from "./IslandScene";
import { cabin } from "./layout/world";
import { WorldErrorBoundary } from "./WorldErrorBoundary";
import type { LabOptions } from "./WorldMount";

const LabScene = process.env.NODE_ENV === "development"
  ? lazy(() => import("./lab/LabScene").then((module) => ({ default: module.LabScene })))
  : null;
const PerfReadout = lazy(() => import("./engine/PerfReadout").then((module) => ({ default: module.PerfReadout })));
const perfFiber = { useThree, addAfterEffect };
// Nothing from `src/games` downloads before a game starts (8.3).
const GameScene = lazy(() => import("../games/GameScene").then((module) => ({ default: module.GameScene })));
const DebugOverlay = process.env.NODE_ENV === "development"
  ? lazy(() => import("./lab/DebugOverlay").then((module) => ({ default: module.DebugOverlay })))
  : null;

const yaw = yawForView(0);
const elevation = (dimetric.elevationDeg * Math.PI) / 180;
const distance = 10;
const dioramaCamera = {
  position: [
    distance * Math.cos(elevation) * Math.sin(yaw),
    distance * Math.sin(elevation),
    distance * Math.cos(elevation) * Math.cos(yaw),
  ] as [number, number, number],
  near: 0.1,
  far: dioramaFar,
};
const perspectiveCamera = {
  position: [2.4, 1.55, 3.8] as [number, number, number],
  fov: 50,
  near: 0.3,
  far: 100,
};
const terrainOrthographicCamera = { ...dioramaCamera, far: overviewFar };
const terrainPerspectiveCamera = { ...perspectiveCamera, far: islandExploreFar };

function FirstFrame() {
  const gl = useThree((state) => state.gl);
  const invalidate = useThree((state) => state.invalidate);

  useLayoutEffect(() => {
    const previousFrame = gl.info.render.frame;
    const unsubscribe = addAfterEffect(() => {
      if (gl.info.render.frame === previousFrame) return;
      unsubscribe();
      if (useWorldStore.getState().status !== "loading") return;
      window.__mwReady = true;
      useWorldStore.setState({ status: "ready", progress: 100 });
    });
    invalidate();
    return unsubscribe;
  }, [gl, invalidate]);

  return null;
}

function LoadingProgress() {
  const progress = useProgress((state) => state.active ? state.progress : 0);

  useEffect(() => {
    const world = useWorldStore.getState();
    if (world.status !== "loading" || !Number.isFinite(progress)) return;
    const next = Math.min(99, Math.round(progress));
    if (next > world.progress) useWorldStore.setState({ progress: next });
  }, [progress]);

  return null;
}

function subscribeToVisibility(callback: () => void) {
  document.addEventListener("visibilitychange", callback);
  return () => document.removeEventListener("visibilitychange", callback);
}

function OverviewFrames() {
  const invalidate = useThree((state) => state.invalidate);
  useEffect(() => {
    const timer = setInterval(invalidate, 1000 / 30);
    return () => clearInterval(timer);
  }, [invalidate]);
  return null;
}

function AutoQuality({ active }: { active: boolean }) {
  const sample = useRef({ seconds: 0, frames: 0 });
  const ceiling = useRef<QualityTier>("high");

  useLayoutEffect(() => {
    sample.current.seconds = sample.current.frames = 0;
  }, [active]);

  useFrame((_, delta) => {
    if (!active || document.hidden) return;
    const measurements = sample.current;
    measurements.seconds += delta;
    measurements.frames++;
    if (measurements.seconds < 10) return;

    const { autoQuality } = useWorldStore.getState();
    const fps = measurements.frames / measurements.seconds;
    measurements.seconds = measurements.frames = 0;
    const tier = nextAutoQuality(autoQuality, fps, ceiling.current);
    if (tier === autoQuality) return;
    // Sustained misses cap this session to avoid repeatedly retrying a heavier tier.
    if (tier === "low" || autoQuality === "high") ceiling.current = tier;
    useWorldStore.setState({ autoQuality: tier });
  });

  return null;
}

export function WorldCanvas({ lab }: { lab?: LabOptions }) {
  // Keep the preview's camera and render settings out of the deferred production bundle.
  const development = process.env.NODE_ENV === "development";
  const home = !development || !lab;
  const island = !development || !lab || Boolean(lab.island);
  const preference = useSettingsStore((state) => state.quality);
  const autoQuality = useWorldStore((state) => state.autoQuality);
  const status = useWorldStore((state) => state.status);
  const arrival = useWorldStore((state) => state.arrival);
  const map = useWorldStore((state) => state.map);
  const game = useWorldStore((state) => state.game);
  const dismissed = useUiStore((state) => state.heroDismissed);
  const covered = useUiStore((state) => Boolean(state.panel || state.settingsOpen));
  const hidden = useSyncExternalStore(subscribeToVisibility, () => document.hidden);
  const quality = (development ? lab?.quality : undefined) ?? (preference === "auto" ? autoQuality : preference);
  const overview = (home && arrival === "overview" && !dismissed) || map === "open";
  const paused = hidden || status === "lost" || ((overview || arrival === "flight" || map) && covered && status === "ready");
  const playing = dismissed && !covered && !paused;
  const live = development && lab ? !paused : playing && !overview;
  const reduceMotion = useReducedMotion();
  const reducedMotion = useCallback(() => {
    if (reduceMotion || quality !== "low") return reduceMotion;
    const world = useWorldStore.getState();
    return world.map === "open" || (home && world.arrival === "overview");
  }, [reduceMotion, quality, home]);
  const animateOverview = overview && status === "ready" && !paused && !reduceMotion && quality !== "low";
  const perspective = development && lab?.perspective && !lab.diorama && !island;
  const orthographicOptions = development && lab?.terrain ? terrainOrthographicCamera : dioramaCamera;
  const perspectiveOptions = development && lab?.terrain ? terrainPerspectiveCamera : perspectiveCamera;
  const previewPipeline = development && lab ? {
    scaleOverride: lab.scaleOverride,
    grade: lab.grade,
    labSky: lab.diorama,
  } : undefined;
  const stats = (!development || !lab) && new URLSearchParams(location.search).has("stats");
  const inputReadout = useRef<((intent: InputIntent) => void) | null>(null);

  const SceneCanvas = development && lab ? Canvas : IslandCanvas;

  return (
    <>
      <LoadingProgress />
      <SceneCanvas
        key={perspective ? 1 : 0}
        aria-hidden="true"
        orthographic={!perspective}
        flat
        shadows="basic"
        camera={perspective ? perspectiveOptions : orthographicOptions}
        gl={{ antialias: false }}
        dpr={[0, Infinity]}
        frameloop={paused ? "never" : live ? "always" : "demand"}
      >
        <WorldErrorBoundary>
          {/* Release scene-owned GPU objects while the context is still lost. */}
          {status !== "lost" && (
            <Suspense>
              <PixelPipeline
                {...previewPipeline}
                cameraReducedMotion={island || (development && lab?.diorama) ? reducedMotion : undefined}
                quality={quality}
                interiorFitWidth={island ? cabin.interiorFitWidth : undefined}
              />
              {island ? (
                <>
                  <IslandScene quality={quality} reducedMotion={reducedMotion}
                    {...(development ? lab?.island : undefined)}
                    scaleOverride={development ? lab?.scaleOverride : undefined}
                    onInput={development && lab?.inputPreview ? (intent) => inputReadout.current?.(intent) : undefined} />
                  {(!development || !lab) && (
                    <AutoQuality active={preference === "auto" && playing && arrival === "landed" && status === "ready" && !game && !map} />
                  )}
                  {game && (
                    // Its own boundary, so the island keeps drawing while the game loads.
                    <Suspense>
                      <GameScene kit={gameKit} game={game} quality={quality} reducedMotion={reducedMotion} />
                    </Suspense>
                  )}
                  {animateOverview && <OverviewFrames />}
                  {stats && (
                    <Suspense>
                      <PerfReadout quality={quality} mode={paused ? "paused" : live || animateOverview ? "live" : "still"}
                        fiber={perfFiber} />
                    </Suspense>
                  )}
                  {lab && DebugOverlay && <DebugOverlay inputListenerRef={lab.inputPreview ? inputReadout : undefined} />}
                  {status === "loading" && <FirstFrame />}
                </>
              ) : lab && LabScene && (
                <LabScene {...lab} reducedMotion={reducedMotion}>
                  {status === "loading" && <FirstFrame />}
                </LabScene>
              )}
            </Suspense>
          )}
        </WorldErrorBoundary>
      </SceneCanvas>
    </>
  );
}
