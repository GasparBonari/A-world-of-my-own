"use client";

import { addAfterEffect, Canvas, useThree } from "@react-three/fiber";
import { lazy, Suspense, useLayoutEffect } from "react";
import { useWorldStore } from "../state/worldStore";
import { dimetric } from "./engine/cameraPresets";
import type { LabOptions } from "./WorldMount";

const LabScene = process.env.NODE_ENV === "development"
  ? lazy(() => import("./lab/LabScene").then((module) => ({ default: module.LabScene })))
  : null;

const yaw = (dimetric.yawDeg * Math.PI) / 180;
const elevation = (dimetric.elevationDeg * Math.PI) / 180;
const distance = 10;
const cameraPosition: [number, number, number] = [
  distance * Math.cos(elevation) * Math.sin(yaw),
  distance * Math.sin(elevation),
  distance * Math.cos(elevation) * Math.cos(yaw),
];

function FirstFrame() {
  const gl = useThree((state) => state.gl);

  useLayoutEffect(() => {
    const previousFrame = gl.info.render.frame;
    const unsubscribe = addAfterEffect(() => {
      if (gl.info.render.frame === previousFrame) return;
      unsubscribe();
      window.__mwReady = true;
      useWorldStore.setState({ status: "ready", progress: 100 });
    });
    return unsubscribe;
  }, [gl]);

  return null;
}

export function WorldCanvas({ lab }: { lab?: LabOptions }) {
  return (
    <Canvas
      aria-hidden="true"
      orthographic
      flat
      camera={{ position: cameraPosition, zoom: 96, near: 0.1, far: 100 }}
      gl={{ antialias: false }}
      dpr={window.devicePixelRatio}
      frameloop={lab ? "always" : "demand"}
    >
      <Suspense fallback={null}>
        {lab && LabScene ? (
          <LabScene {...lab}>
            <FirstFrame />
          </LabScene>
        ) : (
          <FirstFrame />
        )}
      </Suspense>
    </Canvas>
  );
}
