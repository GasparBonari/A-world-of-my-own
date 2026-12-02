"use client";

import { useGLTF, useProgress } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { Suspense, useEffect, useMemo, useRef, type ReactNode } from "react";
import type { Group } from "three";
import palette from "../../../art/palette/palette.json";
import { useSettingsStore } from "../../state/settingsStore";
import { useWorldStore } from "../../state/worldStore";
import type { LabOptions } from "../WorldMount";
import { DebugOverlay } from "./DebugOverlay";
import { LabCameraPan } from "./LabCameraPan";

function LoadingProgress() {
  const progress = useProgress((state) => state.progress);

  useEffect(() => {
    if (Number.isFinite(progress) && useWorldStore.getState().status === "loading") {
      useWorldStore.setState({ progress: Math.min(99, Math.round(progress)) });
    }
  }, [progress]);

  return null;
}

function LabModel({ model, spin, reducedMotion }: Pick<LabOptions, "model" | "spin"> & {
  reducedMotion: () => boolean;
}) {
  const { scene } = useGLTF(`/assets/gen/models/${model}.glb`, false);
  const group = useRef<Group>(null);
  const spinTime = useRef(0);

  useFrame((_, delta) => {
    if (!spin || !group.current || reducedMotion()) return;

    spinTime.current = (spinTime.current + delta) % 8;
    group.current.rotation.y = Math.floor(spinTime.current / 2) * (Math.PI / 2);
  });

  return (
    <group ref={group}>
      <primitive object={scene} />
    </group>
  );
}

export function LabScene({ model, grid, spin, children }: LabOptions & { children: ReactNode }) {
  const reducedMotion = useMemo(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    return () => {
      const { reducedMotion } = useSettingsStore.getState();
      return reducedMotion === "on" || (reducedMotion === "system" && preference.matches);
    };
  }, []);

  return (
    <Suspense fallback={<LoadingProgress />}>
      <color attach="background" args={[palette.paper[3]]} />
      <ambientLight color={palette.paper[3]} intensity={0.65} />
      <directionalLight color={palette.sand[2]} intensity={2.2} position={[3, 5, 4]} />
      <mesh rotation-x={-Math.PI / 2}>
        <planeGeometry args={[4, 4]} />
        <meshLambertMaterial color={palette.rock[2]} />
      </mesh>
      {grid && <gridHelper args={[4, 4, palette.rock[0], palette.rock[1]]} position-y={0.005} />}
      <LabModel model={model} spin={spin} reducedMotion={reducedMotion} />
      <LabCameraPan reducedMotion={reducedMotion} />
      <DebugOverlay />
      {children}
    </Suspense>
  );
}
