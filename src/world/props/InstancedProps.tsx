"use client";

import { useLayoutEffect, useMemo } from "react";
import {
  DynamicDrawUsage, InstancedBufferAttribute, InstancedMesh, Mesh, MeshDepthMaterial, Object3D, PerspectiveCamera,
  Sphere, Vector3, type Box3, type Matrix4,
} from "three";
import { usePlayerStore } from "../../state/playerStore";
import { useWorldStore } from "../../state/worldStore";
import { mergeModelGeometry } from "../assets/mergeModelGeometry";
import { useWorldModels } from "../assets/useWorldModels";
import { fogOffset } from "../engine/arrival";
import { exploreClearance, exploreFocusHeight, segmentBoundsEntry } from "../engine/exploreCamera";
import { qualityTiers, type QualityTier } from "../engine/quality";
import type { TimeOfDayPreset } from "../environment/timeOfDay";
import type { Atlas } from "../materials/atlas";
import { addWindToVertexShader } from "../materials/wind.glsl";
import { createWorldMaterial, setWorldLighting } from "../materials/worldMaterial";
import { beyondScatterFog, scatterModels, type ScatterModel, type ScatterPlacement } from "../terrain/scatter";
import { useSceneFrame } from "../engine/stage";

const models = Object.keys(scatterModels) as ScatterModel[];
const urls = models.map((name) => `/assets/gen/models/${name}.glb`);
const treeBatchSpan = 88;
// Offsetting the grid keeps the peak's pine stands out of four corner cells: 22 tree batches instead of 27.
const treeBatchOrigin = [-4, 32] as const;

function groupInstances(instances: readonly ScatterPlacement[], spatial: boolean) {
  const groups = new Map<string, ScatterPlacement[]>();
  for (const placement of instances) {
    const key = spatial
      ? `${Math.round((placement.x - treeBatchOrigin[0]) / treeBatchSpan)},${
        Math.round((placement.z - treeBatchOrigin[1]) / treeBatchSpan)}`
      : "island";
    const group = groups.get(key);
    if (group) group.push(placement);
    else groups.set(key, [placement]);
  }
  return groups;
}

function createWindClock() {
  const uniform = { value: 0 };
  return {
    uniform,
    advance(delta: number) {
      uniform.value += Math.min(delta, 0.05);
    },
  };
}

type ScatterBatch = {
  mesh: InstancedMesh;
  instances: { matrix: Matrix4; bounds?: Box3; sphere?: Sphere; rank: number }[];
  fades: InstancedBufferAttribute | null;
  slots: Int32Array;
  fadesByInstance: Float32Array;
};

function updateBatch({ mesh, instances, fades, slots, fadesByInstance }: ScatterBatch, {
  camera, forward, occlusion, density, fogFar, fadeStep,
}: {
  camera: Vector3 | null;
  forward: Vector3;
  occlusion: {
    from: { x: number; y: number; z: number };
    to: Vector3;
    padding: number;
    fade: number;
  } | null;
  density: number;
  fogFar: number;
  fadeStep: number;
}) {
  let count = 0;
  for (let index = 0; index < instances.length; index++) {
    const { bounds, sphere, matrix, rank } = instances[index];
    if (rank >= density) break;
    // Fog uses view depth. Keep the instance until its entire sway-padded bound is hidden.
    if (camera && sphere && beyondScatterFog(sphere.center, sphere.radius, camera, forward, fogFar)) continue;
    const slot = count++;
    if (slots[slot] !== index) {
      slots[slot] = index;
      mesh.setMatrixAt(slot, matrix);
      mesh.instanceMatrix.addUpdateRange(slot * 16, 16);
      mesh.instanceMatrix.needsUpdate = true;
    }
    if (fades && bounds) {
      const blocked = occlusion && segmentBoundsEntry(occlusion.from, occlusion.to, bounds, occlusion.padding) !== undefined;
      const goal = blocked ? occlusion.fade : 0;
      const previous = fadesByInstance[index];
      const difference = goal - previous;
      const fade = Math.fround(previous + Math.sign(difference) * Math.min(fadeStep, Math.abs(difference)));
      fadesByInstance[index] = fade;
      if (fades.getX(slot) !== fade) {
        fades.setX(slot, fade);
        fades.addUpdateRange(slot, 1);
        fades.needsUpdate = true;
      }
    }
  }
  mesh.count = count;
  mesh.visible = count > 0;
}

export function InstancedProps({
  atlas, placements, preset, quality, reducedMotion, fadeNearPlayer = false, interiorFocus, snowLine,
}: {
  atlas: Atlas;
  placements: readonly ScatterPlacement[];
  preset: TimeOfDayPreset;
  quality: QualityTier;
  reducedMotion: () => boolean;
  fadeNearPlayer?: boolean;
  interiorFocus?: Vector3;
  snowLine?: number;
}) {
  const files = useWorldModels(urls);
  const wind = useMemo(() => createWindClock(), []);
  const forward = useMemo(() => new Vector3(), []);
  const roomSightline = useMemo(() => new Vector3(), []);
  const { scatterDensity, exploreFogFar } = qualityTiers[quality];
  const material = useMemo(() => createWorldMaterial(atlas, { scatterWind: wind.uniform, snowLine }), [atlas, snowLine, wind]);
  useLayoutEffect(() => setWorldLighting(material, atlas, {
    swatch: preset.sky.bands[0], shadowTint: preset.shadowTint, glint: preset.glint,
  }), [atlas, material, preset]);
  const depth = useMemo(() => {
    const material = new MeshDepthMaterial();
    material.onBeforeCompile = (shader) => {
      shader.uniforms.worldWindTime = wind.uniform;
      shader.vertexShader = addWindToVertexShader(shader.vertexShader);
    };
    return material;
  }, [wind]);

  const batches = useMemo<ScatterBatch[]>(() => {
    const transform = new Object3D();
    return models.flatMap((name, index) => {
      const instances = placements.filter(({ model }) => name === model);
      if (instances.length === 0) return [];

      const { scene } = files[index];
      scene.updateMatrixWorld(true);
      const meshes: Mesh[] = [];
      scene.traverse((node) => {
        if (node instanceof Mesh) meshes.push(node);
      });
      const geometry = mergeModelGeometry(meshes);
      const { wind: weight, shadows } = scatterModels[name];
      geometry.computeBoundingBox();
      geometry.setAttribute("worldWindWeight", new InstancedBufferAttribute(new Float32Array(instances.length).fill(weight), 1));
      const groups = groupInstances(instances, shadows);
      // Smaller tree batches let the sun cull distant stands from the shadow map.
      return Array.from(groups, ([key, group], batchIndex) => {
        const batchGeometry = fadeNearPlayer && batchIndex > 0 ? geometry.clone() : geometry;
        const fades = fadeNearPlayer ? new InstancedBufferAttribute(new Float32Array(group.length), 1).setUsage(DynamicDrawUsage) : null;
        if (fades) batchGeometry.setAttribute("worldFade", fades);
        const mesh = new InstancedMesh(batchGeometry, material, group.length);
        mesh.name = `${name}:${key}`;
        mesh.castShadow = shadows;
        mesh.receiveShadow = true;
        mesh.customDepthMaterial = depth;
        mesh.instanceMatrix.setUsage(DynamicDrawUsage);
        const instances = group.map(({ x, y, z, scale, stretch = 1, yaw, rank }, index) => {
          transform.position.set(x, y, z);
          transform.scale.set(scale, scale * stretch, scale);
          transform.rotation.y = yaw;
          transform.updateMatrix();
          const matrix = transform.matrix.clone();
          mesh.setMatrixAt(index, matrix);
          const bounds = geometry.boundingBox?.clone().applyMatrix4(matrix);
          const sphere = bounds?.getBoundingSphere(new Sphere());
          if (sphere && weight) sphere.radius += 0.38;
          return { matrix, bounds, sphere, rank };
        });
        mesh.instanceMatrix.needsUpdate = true;
        mesh.computeBoundingSphere();
        // Frustum and shadow culling must include the vertex shader's sway.
        if (weight && mesh.boundingSphere) mesh.boundingSphere.radius += 0.38;
        return {
          mesh, instances, fades,
          slots: Int32Array.from(group, (_, index) => index),
          fadesByInstance: new Float32Array(group.length),
        };
      });
    });
  }, [depth, fadeNearPlayer, files, material, placements]);

  useLayoutEffect(() => () => {
    for (const { mesh } of batches) mesh.dispose();
    for (const geometry of new Set(batches.map(({ mesh }) => mesh.geometry))) geometry.dispose();
  }, [batches]);
  useLayoutEffect(() => () => material.dispose(), [material]);
  useLayoutEffect(() => () => depth.dispose(), [depth]);

  useSceneFrame(({ camera }, delta) => {
    const instant = reducedMotion();
    if (!instant) wind.advance(delta);
    const explore = camera instanceof PerspectiveCamera;
    const world = useWorldStore.getState();
    const room = !explore && world.interior && interiorFocus;
    if (explore || room) camera.getWorldDirection(forward);
    const { x, y, z } = usePlayerStore.getState().position;
    // The room needs a wider sightline than the character's third-person camera arm.
    const occlusion = room ? {
      from: room, to: roomSightline.copy(room).addScaledVector(forward, -20), padding: 2.5, fade: 1,
    } : explore ? {
      from: { x, y: y + exploreFocusHeight, z }, to: camera.position, padding: exploreClearance, fade: 0.94,
    } : null;
    const frame = {
      camera: explore ? camera.position : null,
      forward, occlusion, density: scatterDensity, fogFar: exploreFogFar + fogOffset(camera),
      fadeStep: instant || world.status !== "ready" || !occlusion ? Infinity : (room ? delta : Math.min(delta, 0.05)) * 7,
    };
    for (const batch of batches) {
      updateBatch(batch, frame);
    }
  }, -1);

  return batches.map(({ mesh }) => <primitive key={mesh.name} object={mesh} />);
}
