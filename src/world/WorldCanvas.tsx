"use client";

import { addAfterEffect, Canvas, useThree } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei/core/PerformanceMonitor";
import { useProgress } from "@react-three/drei/core/Progress";
import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useSettingsStore } from "../state/settingsStore";
import { useUiStore } from "../state/uiStore";
import { useWorldStore } from "../state/worldStore";
import { dimetric, yawForView } from "./engine/cameraPresets";
import type { InputIntent } from "./engine/inputIntent";
import { IslandCanvas } from "./engine/IslandCanvas";
import { PixelPipeline } from "./engine/PixelPipeline";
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

function increaseQuality() {
  if (!document.hidden) {
    useWorldStore.setState(({ autoQuality }) => ({ autoQuality: autoQuality === "low" ? "medium" : "high" }));
  }
}

function decreaseQuality() {
  if (!document.hidden) {
    useWorldStore.setState(({ autoQuality }) => ({ autoQuality: autoQuality === "high" ? "medium" : "low" }));
  }
}

export function WorldCanvas({ lab }: { lab?: LabOptions }) {
  // Keep the preview's camera and render settings out of the deferred production bundle.
  const development = process.env.NODE_ENV === "development";
  const island = !development || !lab || Boolean(lab.island);
  const preference = useSettingsStore((state) => state.quality);
  const autoQuality = useWorldStore((state) => state.autoQuality);
  const playing = useUiStore((state) => state.heroDismissed && !state.panel && !state.settingsOpen);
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
      >
        <WorldErrorBoundary>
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
                {(!development || !lab) && preference === "auto" && playing &&
                  <PerformanceMonitor iterations={40} onIncline={increaseQuality} onDecline={decreaseQuality} />}
                {lab && DebugOverlay && <DebugOverlay inputListenerRef={lab.inputPreview ? inputReadout : undefined} />}
                <FirstFrame />
              </>
            ) : lab && LabScene && (
              <LabScene {...lab} reducedMotion={reducedMotion}>
                <FirstFrame />
              </LabScene>
            )}
          </Suspense>
        </WorldErrorBoundary>
      </SceneCanvas>
    </>
  );
}
