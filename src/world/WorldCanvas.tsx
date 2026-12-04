"use client";

import { addAfterEffect, Canvas, useThree } from "@react-three/fiber";
import { lazy, Suspense, useLayoutEffect, useMemo } from "react";
import { useSettingsStore } from "../state/settingsStore";
import { useWorldStore } from "../state/worldStore";
import { dimetric, yawForView } from "./engine/cameraPresets";
import { PixelPipeline } from "./engine/PixelPipeline";
import type { LabOptions } from "./WorldMount";

const LabScene = process.env.NODE_ENV === "development"
  ? lazy(() => import("./lab/LabScene").then((module) => ({ default: module.LabScene })))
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
const terrainPerspectiveCamera = { ...perspectiveCamera, far: 180 };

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
    // The demand-rendered home has no scene objects to invalidate after the atlas loads.
    invalidate();
    return unsubscribe;
  }, [gl, invalidate]);

  return null;
}

export function WorldCanvas({ lab }: { lab?: LabOptions }) {
  const perspective = lab?.perspective && !lab.diorama;
  const orthographicOptions = lab?.terrain ? terrainOrthographicCamera : dioramaCamera;
  const perspectiveOptions = lab?.terrain ? terrainPerspectiveCamera : perspectiveCamera;
  const reducedMotion = useMemo(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    return () => {
      const { reducedMotion } = useSettingsStore.getState();
      return reducedMotion === "on" || (reducedMotion === "system" && preference.matches);
    };
  }, []);

  return (
    <Canvas
      key={perspective ? "perspective" : "orthographic"}
      aria-hidden="true"
      orthographic={!perspective}
      flat
      shadows={lab ? "basic" : false}
      camera={perspective ? perspectiveOptions : orthographicOptions}
      gl={{ antialias: false }}
      dpr={[0, Infinity]}
      frameloop={lab ? "always" : "demand"}
    >
      <Suspense fallback={null}>
        <PixelPipeline
          scaleOverride={lab?.scaleOverride}
          cameraReducedMotion={lab?.diorama ? reducedMotion : undefined}
          quality={lab?.quality}
          grade={lab?.grade}
          labSky={lab?.diorama || Boolean(lab?.terrain)}
          orthographicFit={lab?.terrain?.overview ? [400, 225] : undefined}
        />
        {lab && LabScene ? (
          <LabScene {...lab} reducedMotion={reducedMotion}>
            <FirstFrame />
          </LabScene>
        ) : (
          <FirstFrame />
        )}
      </Suspense>
    </Canvas>
  );
}
