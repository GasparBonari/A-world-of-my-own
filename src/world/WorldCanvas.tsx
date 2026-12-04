"use client";

import { addAfterEffect, Canvas, useThree } from "@react-three/fiber";
import { lazy, Suspense, useCallback, useLayoutEffect, useMemo, useRef } from "react";
import { useSettingsStore } from "../state/settingsStore";
import { useWorldStore } from "../state/worldStore";
import { dimetric, yawForView } from "./engine/cameraPresets";
import type { InputIntent } from "./engine/inputIntent";
import { IslandCanvas } from "./engine/IslandCanvas";
import { PixelPipeline } from "./engine/PixelPipeline";
import { islandExploreFar } from "./environment/timeOfDay";
import { IslandScene } from "./IslandScene";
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
      window.__mwReady = true;
      useWorldStore.setState({ status: "ready", progress: 100 });
    });
    invalidate();
    return unsubscribe;
  }, [gl, invalidate]);

  return null;
}

export function WorldCanvas({ lab }: { lab?: LabOptions }) {
  const island = !lab || Boolean(lab.island);
  const perspective = lab?.perspective && !lab.diorama && !island;
  const orthographicOptions = lab?.terrain || lab?.island?.overview ? terrainOrthographicCamera : dioramaCamera;
  const perspectiveOptions = lab?.terrain ? terrainPerspectiveCamera : perspectiveCamera;
  const reducedMotion = useMemo(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    return () => {
      const { reducedMotion } = useSettingsStore.getState();
      return reducedMotion === "on" || (reducedMotion === "system" && preference.matches);
    };
  }, []);
  const inputReadout = useRef<((intent: InputIntent) => void) | null>(null);
  const reportInput = useCallback((intent: InputIntent) => inputReadout.current?.(intent), []);

  const SceneCanvas = process.env.NODE_ENV === "development" && lab ? Canvas : IslandCanvas;

  return (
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
            scaleOverride={lab?.scaleOverride}
            cameraReducedMotion={island || lab?.diorama ? reducedMotion : undefined}
            quality={lab?.quality}
            grade={lab?.grade}
            labSky={lab?.diorama}
            orthographicFit={lab?.island?.overview ? [365, 205] : lab?.terrain?.overview ? [400, 225] : undefined}
          />
          {island ? (
            <>
              <IslandScene quality={lab?.quality ?? "medium"} reducedMotion={reducedMotion}
                {...lab?.island} onInput={lab?.inputPreview ? reportInput : undefined} />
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
  );
}
