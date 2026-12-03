"use client";

import { useGLTF } from "@react-three/drei";
import { useFrame, useThree } from "@react-three/fiber";
import { useLayoutEffect, useMemo, useRef } from "react";
import {
  Box3, DynamicDrawUsage, Float32BufferAttribute, Mesh, PerspectiveCamera, Uint8BufferAttribute,
  Vector3, type BufferGeometry, type Material,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { usePlayerStore } from "../../state/playerStore";
import { loadModel } from "../assets/loadModel";
import { readModelColliders } from "../assets/modelColliders";
import { createColliderIndex, type Collider } from "../collision/colliders";
import { exploreClearance, exploreFocusHeight, segmentBoundsEntry } from "../engine/exploreCamera";
import { bindInput, type WorldInput } from "../engine/input";
import type { InputIntent } from "../engine/inputIntent";
import type { Atlas } from "../materials/atlas";
import { createAtlasGeometry, type AtlasFace, type Point3 } from "../materials/atlasGeometry";
import { Player } from "../player/Player";
import { createOceanV1 } from "../water/oceanV1";
import { DioramaCamera } from "./DioramaCamera";
import { cabinPosition, placements, playerSpawn, sampleDioramaPlayerGround, solidPropRadii } from "./dioramaLayout";
import { dioramaHeight, shore, terrainFaces } from "./dioramaTerrain";

const models = ["cabin", "character", ...new Set(placements.map(([name]) => name))];

function mergeStaticModels(meshes: readonly Mesh[]) {
  const sources = meshes.map((mesh) => {
    const geometry = mesh.geometry.clone();
    // Decode the normalized GLB attributes before baking metre-scale transforms.
    for (const name of ["position", "normal"]) {
      const attribute = geometry.getAttribute(name);
      const values = Array.from({ length: attribute.count }, (_, index) =>
        [attribute.getX(index), attribute.getY(index), attribute.getZ(index)],
      ).flat();
      geometry.setAttribute(name, new Float32BufferAttribute(values, 3));
    }
    return geometry.applyMatrix4(mesh.matrixWorld);
  });
  const result = mergeGeometries(sources);
  sources.forEach((source) => source.dispose());
  if (!result) throw new Error("Diorama meshes have incompatible geometry.");
  return result;
}

function meadowDetails() {
  const faces: AtlasFace[] = [];
  let seed = 1207;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  for (const [centerX, centerZ] of [[-5.8, 3.75], [-3.6, 6.15], [0.28, 7.15], [3.8, 6.1], [6.8, 4.27], [7, 0.02], [-7.3, -0.2], [-3, -7.2], [6.1, -7.2], [-7, 6.0]]) {
    for (let index = 0; index < 15; index++) {
      const x = centerX + (random() - 0.5) * 2.45;
      const z = centerZ + (random() - 0.5) * 1.85;
      const y = dioramaHeight(x, z) - 0.035;
      const height = 0.17 + (index % 4) * 0.048;
      const tuft: [Point3, Point3, Point3] = [[x - 0.11, y, z], [x + 0.12, y, z + 0.09], [x + 0.13, y + height, z + 0.06]];
      const cell = index % 4 === 1 ? "grass_1" : "grass_3";
      faces.push({ points: tuft, cell }, { points: [tuft[0], tuft[2], tuft[1]], cell });
    }
  }

  return faces;
}

type DioramaProps = {
  atlas: Atlas;
  material: Material;
  focus: Vector3;
  initialExploreYaw?: number;
  onInput?: (intent: InputIntent) => void;
  reducedMotion: () => boolean;
};

export function Diorama({ atlas, material, focus, initialExploreYaw, onInput, reducedMotion }: DioramaProps) {
  const canvas = useThree((state) => state.gl.domElement);
  const input = useRef<WorldInput>(null);
  const target = useMemo(() => new Vector3(), []);
  useLayoutEffect(() => {
    const binding = bindInput(canvas);
    input.current = binding;
    return () => {
      input.current = null;
      binding.dispose();
    };
  }, [canvas]);

  const files = useGLTF(models.map((name) => `/assets/gen/models/${name}.glb`), false);
  const cabin = useMemo(() => {
    const model = loadModel(files[0].scene, material);
    model.position.set(...cabinPosition);
    model.traverse((node) => {
      if (node instanceof Mesh) node.castShadow = node.receiveShadow = true;
    });
    model.updateMatrixWorld(true);
    return model;
  }, [files, material]);
  const { geometry, world, updatePropFades } = useMemo(() => {
    const meshes: Mesh[] = [];
    const colliders: Collider[] = readModelColliders(cabin);
    const occluders: { bounds: Box3; start: number; end: number; fade: number }[] = [];
    let vertexCount = 0;
    for (const [name, x, z, scale, rotation, groundOffset = -0.15] of placements) {
      const instance = files[models.indexOf(name)].scene.clone();
      instance.position.set(x, dioramaHeight(x, z) + groundOffset, z);
      instance.scale.setScalar(scale);
      instance.rotation.y = rotation;
      const authored = readModelColliders(instance);
      colliders.push(...authored);
      const radius = solidPropRadii[name];
      if (!authored.length && radius) colliders.push({ shape: "circle", x, z, radius: radius * scale });
      const start = vertexCount;
      instance.traverse((object) => {
        if (!(object instanceof Mesh)) return;
        meshes.push(object);
        vertexCount += object.geometry.getAttribute("position").count;
      });
      occluders.push({ bounds: new Box3().setFromObject(instance, true), start, end: vertexCount, fade: 0 });
    }
    // Per-placement fades share the merged prop draw and its WorldMaterial.
    const props = mergeStaticModels(meshes);
    const fades = new Uint8BufferAttribute(new Uint8Array(vertexCount), 1, true).setUsage(DynamicDrawUsage);
    props.setAttribute("worldFade", fades);
    return {
      geometry: {
        props,
        ground: createAtlasGeometry(atlas, [...terrainFaces, ...meadowDetails()]),
        water: createOceanV1(atlas, shore),
      } satisfies Record<string, BufferGeometry>,
      world: { nearby: createColliderIndex(colliders), sampleGround: sampleDioramaPlayerGround },
      updatePropFades(camera: Vector3 | null, delta: number, instant: boolean) {
        const { x, y, z } = usePlayerStore.getState().position;
        target.set(x, y + exploreFocusHeight, z);
        for (const occluder of occluders) {
          const { bounds, start, end, fade } = occluder;
          const blocked = camera && segmentBoundsEntry(target, camera, bounds, exploreClearance) !== undefined;
          const goal = Number(Boolean(blocked)) * 16;
          occluder.fade = instant ? goal : fade + Math.sign(goal - fade) * Math.min(Math.abs(goal - fade), delta * 100);
          const next = Math.round(occluder.fade);
          if (next === Math.round(fade)) continue;
          fades.array.fill(Math.round(next * 255 / 16), start, end);
          fades.addUpdateRange(start, end - start);
          fades.needsUpdate = true;
        }
      },
    };
  }, [atlas, cabin, files, target]);
  useLayoutEffect(() => () => {
    Object.values(geometry).forEach((part) => part.dispose());
  }, [geometry]);

  useFrame(({ camera }, delta) => {
    const explore = camera instanceof PerspectiveCamera;
    updatePropFades(explore ? camera.position : null, Math.max(0, Math.min(delta, 0.05)), !explore || reducedMotion());
  }, -1);

  return (
    <>
      <primitive object={cabin} />
      <mesh geometry={geometry.props} material={material} castShadow receiveShadow />
      <mesh geometry={geometry.ground} material={material} castShadow receiveShadow />
      <mesh geometry={geometry.water} material={material} receiveShadow />
      <Player scene={files[1].scene} material={material} spawn={playerSpawn} world={world}
        reducedMotion={reducedMotion} input={input} onInput={onInput} />
      <DioramaCamera
        cabin={cabin}
        focus={focus}
        initialExploreYaw={initialExploreYaw}
        input={input}
        reducedMotion={reducedMotion}
      />
    </>
  );
}
