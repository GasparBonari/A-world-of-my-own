"use client";

import { useGLTF, useProgress } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import { Float32BufferAttribute, PlaneGeometry, type Group, type Material } from "three";
import palette from "../../../art/palette/palette.json";
import { useSettingsStore } from "../../state/settingsStore";
import { useWorldStore } from "../../state/worldStore";
import { loadModel } from "../assets/loadModel";
import { atlasCell, useAtlas, type Atlas } from "../materials/atlas";
import { createWorldMaterial } from "../materials/worldMaterial";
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

function LabGround({ atlas, atlasPreview, material }: { atlas: Atlas; atlasPreview: boolean; material: Material }) {
  const geometry = useMemo(() => {
    const size = 4;
    const plane = new PlaneGeometry(size, size);
    const cell = atlasCell(atlas, atlasPreview ? "tile_planks" : "rock_2");
    const uv = plane.getAttribute("uv");
    if (atlasPreview) {
      for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, (uv.getX(i) - 0.5) * size, (uv.getY(i) - 0.5) * size);
      }
    }
    plane.setAttribute("uv1", new Float32BufferAttribute(Array.from({ length: uv.count }).flatMap(() => cell), 2));
    return plane;
  }, [atlas, atlasPreview]);
  useLayoutEffect(() => () => geometry.dispose(), [geometry]);

  return <mesh rotation-x={-Math.PI / 2} geometry={geometry} material={material} />;
}

type LabSceneProps = LabOptions & { children: ReactNode };

function LabPreview({ model, grid, spin, atlasPreview, children }: LabSceneProps) {
  const { scene } = useGLTF(`/assets/gen/models/${model}.glb`, false);
  const atlas = useAtlas();
  const material = useMemo(() => createWorldMaterial(atlas), [atlas]);
  useLayoutEffect(() => () => material.dispose(), [material]);
  const previewModel = useMemo(() => loadModel(scene, material), [scene, material]);
  const group = useRef<Group>(null);
  const spinTime = useRef(0);

  const reducedMotion = useMemo(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    return () => {
      const { reducedMotion } = useSettingsStore.getState();
      return reducedMotion === "on" || (reducedMotion === "system" && preference.matches);
    };
  }, []);

  useFrame((_, delta) => {
    if (!spin || !group.current || reducedMotion()) return;

    spinTime.current = (spinTime.current + delta) % 8;
    group.current.rotation.y = Math.floor(spinTime.current / 2) * (Math.PI / 2);
  });

  return (
    <>
      <color attach="background" args={[palette.paper[3]]} />
      <ambientLight intensity={0.18} />
      <directionalLight intensity={1} position={[-3, 5, 4]} />
      <LabGround atlas={atlas} atlasPreview={atlasPreview} material={material} />
      {grid && <gridHelper args={[4, 4, palette.rock[0], palette.rock[1]]} position-y={0.005} />}
      <group ref={group}>
        <primitive object={previewModel} />
      </group>
      <LabCameraPan reducedMotion={reducedMotion} />
      <DebugOverlay />
      {children}
    </>
  );
}

export function LabScene(props: LabSceneProps) {
  return (
    <Suspense fallback={<LoadingProgress />}>
      <LabPreview {...props} />
    </Suspense>
  );
}
