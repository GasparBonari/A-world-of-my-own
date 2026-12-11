"use client";

import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useCallback, useLayoutEffect, useMemo, useRef, type ReactNode } from "react";
import {
  Box3, Color, Float32BufferAttribute, Fog, GridHelper, MathUtils, Mesh, PerspectiveCamera, PlaneGeometry,
  Vector3, type Group, type Material,
} from "three";
import palette from "../../../art/palette/palette.json";
import { loadModel } from "../assets/loadModel";
import type { InputIntent } from "../engine/inputIntent";
import { qualityTiers } from "../engine/quality";
import { Sun } from "../environment/Sun";
import { exploreFogNear, goldenHour } from "../environment/timeOfDay";
import { atlasCell, useAtlas, type Atlas } from "../materials/atlas";
import { normalLightOutput, skipOutlineOutput } from "../materials/post.glsl";
import { createWorldMaterial } from "../materials/worldMaterial";
import { snowboardPoses, type SnowboardPoseName } from "../../games/snowboard/poses";
import type { LabOptions } from "../WorldMount";
import { CabinInteriorPreview } from "./CabinInteriorPreview";
import { DebugOverlay } from "./DebugOverlay";
import { Diorama } from "./Diorama";
import { LabCameraPan } from "./LabCameraPan";
import { LabCharacter } from "./LabCharacter";
import { TerrainPreview } from "./TerrainPreview";

function LabGround({ atlas, tile, material, size }: {
  atlas: Atlas; tile?: string; material: Material; size: number;
}) {
  const geometry = useMemo(() => {
    const plane = new PlaneGeometry(size, size);
    const cell = atlasCell(atlas, tile ?? "rock_2");
    const uv = plane.getAttribute("uv");
    if (tile) {
      for (let i = 0; i < uv.count; i++) {
        uv.setXY(i, (uv.getX(i) - 0.5) * size, (uv.getY(i) - 0.5) * size);
      }
    }
    plane.setAttribute("uv1", new Float32BufferAttribute(Array.from({ length: uv.count }).flatMap(() => cell), 2));
    return plane;
  }, [atlas, tile, size]);
  useLayoutEffect(() => () => geometry.dispose(), [geometry]);

  return <mesh rotation-x={-Math.PI / 2} geometry={geometry} material={material} receiveShadow />;
}
type LabSceneProps = LabOptions & { children: ReactNode; reducedMotion: () => boolean };

function LabGrid({ size }: { size: number }) {
  const grid = useMemo(() => {
    const helper = new GridHelper(size, size, palette.rock[0], palette.rock[1]);
    helper.position.y = 0.005;
    helper.renderOrder = 1;
    helper.material.depthWrite = false;
    // WebGL requires an output for every active draw buffer, including debug draws.
    helper.material.onBeforeCompile = (shader) => {
      shader.fragmentShader = normalLightOutput + shader.fragmentShader
        .replace("#include <opaque_fragment>", `#include <opaque_fragment>\n${skipOutlineOutput}`);
    };
    return helper;
  }, [size]);
  useLayoutEffect(() => () => grid.dispose(), [grid]);
  return <primitive object={grid} />;
}

function loadPreviewModel(scene: Group, material: Material) {
  const model = loadModel(scene, material);
  model.traverse((node) => {
    if (node instanceof Mesh) node.castShadow = node.receiveShadow = true;
  });
  return model;
}

function LabSnowboard({ scene, material, pose, reducedMotion }: {
  scene: Group;
  material: Material;
  pose: SnowboardPoseName;
  reducedMotion: () => boolean;
}) {
  const { scene: boardSource } = useGLTF("/assets/gen/models/board_snow.glb", false);
  const board = useMemo(() => loadPreviewModel(boardSource, material), [boardSource, material]);
  const { rider, tilt: [x, y, z], height } = snowboardPoses[pose];
  const radians = MathUtils.degToRad;

  return (
    <group position-y={height} rotation={[radians(x), radians(y), radians(z)]}>
      <LabCharacter scene={scene} material={material} fixedPose={rider} reducedMotion={reducedMotion} />
      {/* The board's −Z nose points along the rider's +X stance. */}
      <group rotation-y={-Math.PI / 2}>
        <primitive object={board} />
      </group>
    </group>
  );
}

function LabPreview({ model, view, grid, spin, atlasPreview, jointPose, pose, poseFrame, expression, snowboardPose, atlas, material, focus, reducedMotion }:
  Pick<LabOptions, "model" | "view" | "grid" | "spin" | "atlasPreview" | "jointPose" | "pose" | "poseFrame" | "expression" | "snowboardPose"> & {
  atlas: Atlas;
  material: Material;
  focus: Vector3;
  reducedMotion: () => boolean;
}) {
  const { scene } = useGLTF(`/assets/gen/models/${model}.glb`, false);
  const isCharacter = jointPose !== undefined || snowboardPose !== undefined;
  const previewModel = useMemo(() => isCharacter ? null : loadPreviewModel(scene, material), [scene, material, isCharacter]);
  const groundSize = useMemo(() => {
    const { min, max } = new Box3().setFromObject(scene);
    // Fit the full rotation and keep a border for cast shadows.
    const radius = Math.hypot(Math.max(-min.x, max.x), Math.max(-min.z, max.z));
    return Math.max(4, 2 * Math.ceil(radius + 1));
  }, [scene]);
  const group = useRef<Group>(null);
  const spinTime = useRef(0);

  useFrame((_, delta) => {
    if (!group.current) return;
    if (spin && !reducedMotion()) spinTime.current = (spinTime.current + delta) % 8;
    const spinSteps = spin ? Math.floor(spinTime.current / 2) : 0;
    group.current.rotation.y = (spinSteps - view) * (Math.PI / 2);
  });

  return (
    <>
      <LabGround atlas={atlas} tile={atlasPreview ? "tile_planks" : snowboardPose ? "tile_snow_ground" : undefined} material={material} size={groundSize} />
      {grid && <LabGrid size={groundSize} />}
      <group ref={group}>
        {jointPose && (
          <LabCharacter
            scene={scene}
            material={material}
            jointPose={jointPose}
            pose={pose}
            poseFrame={poseFrame}
            expression={expression}
            reducedMotion={reducedMotion}
          />
        )}
        {snowboardPose && <LabSnowboard scene={scene} material={material} pose={snowboardPose} reducedMotion={reducedMotion} />}
        {previewModel && <primitive object={previewModel} />}
      </group>
      <LabCameraPan focus={focus} reducedMotion={reducedMotion} />
    </>
  );
}

export function LabScene({ children, diorama, cabinInterior, terrain, inputPreview, perspective, view, reducedMotion, ...preview }: LabSceneProps) {
  const atlas = useAtlas();
  const preset = goldenHour;
  const terrainPreview = terrain !== undefined;
  const material = useMemo(() => terrainPreview ? null : createWorldMaterial(atlas, {
    swatch: diorama ? preset.sky.bands[0] : preset.fogColor,
    shadowTint: preset.shadowTint,
    emissiveBoost: preset.emissiveBoost,
  }), [atlas, diorama, preset, terrainPreview]);
  useLayoutEffect(() => () => material?.dispose(), [material]);
  const backdrop = useMemo(() => new Color(palette.paper[3]), []);
  const fog = useMemo(() => new Fog(palette.sky[3], exploreFogNear, qualityTiers[preview.quality].exploreFogFar), [preview.quality]);
  useFrame(({ camera, scene }) => {
    // The page supplies the turntable and cabin backdrops outside the glow pass.
    if (!diorama) return;
    const explore = camera instanceof PerspectiveCamera;
    scene.background = explore ? null : backdrop;
    scene.fog = explore ? fog : null;
  }, -1);
  const focus = useMemo(() => new Vector3(), []);
  const inputReadout = useRef<((intent: InputIntent) => void) | null>(null);
  const reportInput = useCallback((intent: InputIntent) => inputReadout.current?.(intent), []);
  const shared = { atlas, focus, reducedMotion };

  return (
    <>
      <Sun preset={preset} focus={focus} />
      {terrain && <TerrainPreview {...shared} {...terrain} quality={preview.quality} scaleOverride={preview.scaleOverride} view={view} />}
      {material && diorama && (
        <Diorama {...shared} material={material}
          initialExploreYaw={perspective ? (26 + 90 * view) * Math.PI / 180 : undefined}
          onInput={inputPreview ? reportInput : undefined} />
      )}
      {material && cabinInterior && (
        <CabinInteriorPreview material={material} view={view} focus={focus} reducedMotion={reducedMotion} />
      )}
      {material && !diorama && !cabinInterior && (
        <LabPreview {...preview} {...shared} material={material} view={view} />
      )}
      <DebugOverlay inputListenerRef={inputPreview ? inputReadout : undefined} />
      {children}
    </>
  );
}
