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
import { sampleSurfPose, surfPoses, surfRotationOrder, type SurfPoseName, type SurfTransform } from "../../games/surf/poses";
import { createCharacter } from "../player/character";
import { poseFrameAt } from "../player/poseSampler";
import type { LabOptions } from "../WorldMount";
import { CabinInteriorPreview } from "./CabinInteriorPreview";
import { DebugOverlay } from "./DebugOverlay";
import { Diorama } from "./Diorama";
import { LabCameraPan } from "./LabCameraPan";
import { LabCharacter } from "./LabCharacter";
import { TerrainPreview } from "./TerrainPreview";

function LabGround({ atlas, tile, material, size, y = 0 }: {
  atlas: Atlas; tile?: string; material: Material; size: number; y?: number;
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

  return <mesh position-y={y} rotation-x={-Math.PI / 2} geometry={geometry} material={material} receiveShadow />;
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

function place(group: Group | null, { at, rot }: SurfTransform) {
  if (!group) return;
  group.position.set(...at);
  group.rotation.set(MathUtils.degToRad(rot[0]), MathUtils.degToRad(rot[1]), MathUtils.degToRad(rot[2]), surfRotationOrder);
}

/** The surfer and board in their shared frame. Once-only clips replay after a one-second hold. */
function LabSurf({ scene, material, pose, frame, reducedMotion }: {
  scene: Group;
  material: Material;
  pose: SurfPoseName;
  frame?: number;
  reducedMotion: () => boolean;
}) {
  const { scene: boardSource } = useGLTF("/assets/gen/models/board_surf.glb", false);
  const board = useMemo(() => loadPreviewModel(boardSource, material), [boardSource, material]);
  const character = useMemo(() => createCharacter(scene, material), [scene, material]);
  const frameGroup = useRef<Group>(null);
  const bodyGroup = useRef<Group>(null);
  const boardGroup = useRef<Group>(null);
  const playback = useRef({ elapsed: 0, step: -1 });
  const clip = surfPoses[pose];

  const apply = useCallback((step: number) => {
    const { tilt, body, joints, board: boardAt } = sampleSurfPose(clip, step);
    place(frameGroup.current, { at: [0, 0, 0], rot: tilt });
    place(bodyGroup.current, body);
    place(boardGroup.current, boardAt);
    character.setPose({ joints });
  }, [character, clip]);

  useLayoutEffect(() => {
    playback.current = { elapsed: 0, step: frame ?? 0 };
    apply(frame ?? 0);
  }, [apply, frame]);
  useLayoutEffect(() => () => {
    character.mesh.geometry.dispose();
    character.mesh.skeleton.dispose();
  }, [character]);

  useFrame((_, delta) => {
    if (frame !== undefined) return;
    const clock = playback.current;
    clock.elapsed = reducedMotion() ? 0 : clock.elapsed + delta;
    const step = poseFrameAt(clock.elapsed) % (clip.duration + ("once" in clip ? 12 : 0));
    if (step === clock.step) return;
    clock.step = step;
    apply(step);
  });

  return (
    <group ref={frameGroup}>
      <group ref={bodyGroup}><primitive object={character.mesh} /></group>
      <group ref={boardGroup}><primitive object={board} /></group>
    </group>
  );
}

/** Where the lab's surface sits for a surf pose: sand on foot, the sea level on the board, or low enough to show the legs. */
function surfGround(surf: NonNullable<LabOptions["surf"]>) {
  if (surf.pose === "carry") return { tile: "tile_sand", y: 0 };
  if (!surf.water) return { tile: "tile_sand", y: -1.6 };
  return { tile: "water_2", y: surf.pose === "wade" ? 0.36 : 0 };
}

function LabPreview({ model, view, grid, spin, atlasPreview, jointPose, pose, poseFrame, expression, snowboardPose, surf, atlas, material, focus, reducedMotion }:
  Pick<LabOptions, "model" | "view" | "grid" | "spin" | "atlasPreview" | "jointPose" | "pose" | "poseFrame" | "expression" | "snowboardPose" | "surf"> & {
  atlas: Atlas;
  material: Material;
  focus: Vector3;
  reducedMotion: () => boolean;
}) {
  const { scene } = useGLTF(`/assets/gen/models/${model}.glb`, false);
  const isCharacter = jointPose !== undefined || snowboardPose !== undefined || surf !== undefined;
  const surfFloor = surf && surfGround(surf);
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
      <LabGround atlas={atlas} tile={atlasPreview ? "tile_planks" : snowboardPose ? "tile_snow_ground" : surfFloor?.tile}
        material={material} size={groundSize} y={surfFloor?.y} />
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
        {surf && <LabSurf scene={scene} material={material} pose={surf.pose} frame={surf.frame} reducedMotion={reducedMotion} />}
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
