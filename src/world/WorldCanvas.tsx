"use client";

import { addAfterEffect, Canvas, useFrame, useThree } from "@react-three/fiber";
import { useProgress } from "@react-three/drei/core/Progress";
import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useSyncExternalStore } from "react";
import { useSettingsStore } from "../state/settingsStore";
import { useUiStore } from "../state/uiStore";
import { useWorldStore } from "../state/worldStore";
import { dimetric, yawForView } from "./engine/cameraPresets";
import type { InputIntent } from "./engine/inputIntent";
import { IslandCanvas } from "./engine/IslandCanvas";
import { PerfReadout } from "./engine/PerfReadout";
import { PixelPipeline } from "./engine/PixelPipeline";
import { nextAutoQuality, type QualityTier } from "./engine/quality";
import { islandExploreFar } from "./environment/timeOfDay";
import { IslandScene } from "./IslandScene";
import { cabin } from "./layout/world";
import { WorldErrorBoundary } from "./WorldErrorBoundary";
import type { LabOptions } from "./WorldMount";

const LabScene = process.env.NODE_ENV === "development"
  ? lazy(() => import("./lab/LabScene").then((module) => ({ default: module.LabScene })))
  : null;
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
  far: 100,
};
const perspectiveCamera = {
  position: [2.4, 1.55, 3.8] as [number, number, number],
  fov: 50,
  near: 0.3,
  far: 100,
};
const terrainOrthographicCamera = { ...dioramaCamera, far: 800 };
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
    if (!Number.isFinite(progress) || useWorldStore.getState().status !== "loading") return;
    useWorldStore.setState({ progress: Math.min(99, Math.max(0, Math.round(progress))) });
  }, [progress]);

  return null;
}

function subscribeToVisibility(callback: () => void) {
  document.addEventListener("visibilitychange", callback);
  return () => document.removeEventListener("visibilitychange", callback);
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
  const island = !development || !lab || Boolean(lab.island);
  const preference = useSettingsStore((state) => state.quality);
  const autoQuality = useWorldStore((state) => state.autoQuality);
  const status = useWorldStore((state) => state.status);
  const playing = useUiStore((state) => state.heroDismissed && !state.panel && !state.settingsOpen);
  const hidden = useSyncExternalStore(subscribeToVisibility, () => document.hidden);
  const live = !hidden && (Boolean(lab) || playing);
  const quality = (development ? lab?.quality : undefined) ?? (preference === "auto" ? autoQuality : preference);
  const perspective = development && lab?.perspective && !lab.diorama && !island;
  const orthographicOptions = development && (lab?.terrain || lab?.island?.overview)
    ? terrainOrthographicCamera : dioramaCamera;
  const perspectiveOptions = development && lab?.terrain ? terrainPerspectiveCamera : perspectiveCamera;
  const previewPipeline = development && lab ? {
    scaleOverride: lab.scaleOverride,
    grade: lab.grade,
    labSky: lab.diorama,
    orthographicFit: lab.island?.overview ? [365, 205] as const : lab.terrain?.overview ? [400, 225] as const : undefined,
  } : undefined;
  const reducedMotion = useMemo(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    return () => {
      const { reducedMotion } = useSettingsStore.getState();
      return reducedMotion === "on" || (reducedMotion === "system" && preference.matches);
    };
  }, []);
  const stats = useMemo(() => !lab && new URLSearchParams(location.search).has("stats"), [lab]);
  const inputReadout = useRef<((intent: InputIntent) => void) | null>(null);
  const reportInput = useCallback((intent: InputIntent) => inputReadout.current?.(intent), []);

  const SceneCanvas = development && lab ? Canvas : IslandCanvas;

  return (
    <>
      <LoadingProgress />
      <SceneCanvas
        key={perspective ? "perspective" : "orthographic"}
        aria-hidden="true"
        orthographic={!perspective}
        flat
        shadows="basic"
        camera={perspective ? perspectiveOptions : orthographicOptions}
        gl={{ antialias: false }}
        dpr={[0, Infinity]}
        frameloop={status === "lost" ? "never" : live ? "always" : "demand"}
      >
        <WorldErrorBoundary>
          {/* Release scene-owned GPU objects while the context is still lost. */}
          {status !== "lost" && (
            <Suspense fallback={null}>
              <PixelPipeline
                {...previewPipeline}
                cameraReducedMotion={island || lab?.diorama ? reducedMotion : undefined}
                quality={quality}
                interiorFitWidth={island ? cabin.interiorFitWidth : undefined}
              />
              {island ? (
                <>
                  <IslandScene quality={quality} reducedMotion={reducedMotion} behindHero={!development || !lab}
                    {...(development ? lab?.island : undefined)}
                    onInput={development && lab?.inputPreview ? reportInput : undefined} />
                  {(!development || !lab) && (
                    <AutoQuality active={preference === "auto" && live && status === "ready"} />
                  )}
                  {stats && <PerfReadout quality={quality} />}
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
