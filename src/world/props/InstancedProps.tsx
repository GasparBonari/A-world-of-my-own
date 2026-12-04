"use client";

import { useGLTF } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo } from "react";
import { InstancedBufferAttribute, InstancedMesh, Mesh, MeshDepthMaterial, Object3D } from "three";
import { mergeModelGeometry } from "../assets/mergeModelGeometry";
import { qualityTiers, type QualityTier } from "../engine/quality";
import type { TimeOfDayPreset } from "../environment/timeOfDay";
import type { Atlas } from "../materials/atlas";
import { addWindToVertexShader } from "../materials/wind.glsl";
import { createWorldMaterial } from "../materials/worldMaterial";
import { scatterModels, type ScatterModel, type ScatterPlacement } from "../terrain/scatter";

const models = Object.keys(scatterModels) as ScatterModel[];
const urls = models.map((name) => `/assets/gen/models/${name}.glb`);
const treeBatchSpan = 88;

function groupInstances(instances: readonly ScatterPlacement[], spatial: boolean) {
  const groups = new Map<string, ScatterPlacement[]>();
  for (const placement of instances) {
    const key = spatial
      ? `${Math.round(placement.x / treeBatchSpan)},${Math.round(placement.z / treeBatchSpan)}`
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

export function InstancedProps({ atlas, placements, preset, quality, reducedMotion }: {
  atlas: Atlas;
  placements: readonly ScatterPlacement[];
  preset: TimeOfDayPreset;
  quality: QualityTier;
  reducedMotion: () => boolean;
}) {
  const files = useGLTF(urls, false);
  const wind = useMemo(() => createWindClock(), []);
  const material = useMemo(() => createWorldMaterial(atlas, {
    swatch: "sky_3",
    shadowTint: preset.shadowTint,
    scatterWind: wind.uniform,
  }), [atlas, preset.shadowTint, wind]);
  const depth = useMemo(() => {
    const material = new MeshDepthMaterial();
    material.onBeforeCompile = (shader) => {
      shader.uniforms.worldWindTime = wind.uniform;
      shader.vertexShader = addWindToVertexShader(shader.vertexShader);
    };
    return material;
  }, [wind]);

  const batches = useMemo(() => {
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
      geometry.setAttribute("worldWindWeight", new InstancedBufferAttribute(new Float32Array(instances.length).fill(weight), 1));
      // Smaller tree batches let the sun cull distant stands from the shadow map.
      return Array.from(groupInstances(instances, shadows), ([key, group]) => {
        const mesh = new InstancedMesh(geometry, material, group.length);
        mesh.name = `${name}:${key}`;
        mesh.castShadow = shadows;
        mesh.receiveShadow = true;
        mesh.customDepthMaterial = depth;
        group.forEach(({ x, y, z, scale, yaw }, index) => {
          transform.position.set(x, y, z);
          transform.scale.setScalar(scale);
          transform.rotation.y = yaw;
          transform.updateMatrix();
          mesh.setMatrixAt(index, transform.matrix);
        });
        mesh.instanceMatrix.needsUpdate = true;
        mesh.computeBoundingSphere();
        // Frustum and shadow culling must include the vertex shader's sway.
        if (weight && mesh.boundingSphere) mesh.boundingSphere.radius += 0.38;
        return { mesh, group };
      });
    });
  }, [depth, files, material, placements]);

  useLayoutEffect(() => () => {
    for (const { mesh } of batches) mesh.dispose();
    for (const geometry of new Set(batches.map(({ mesh }) => mesh.geometry))) geometry.dispose();
  }, [batches]);
  useLayoutEffect(() => () => material.dispose(), [material]);
  useLayoutEffect(() => () => depth.dispose(), [depth]);

  useFrame((_, delta) => {
    if (!reducedMotion()) wind.advance(delta);
  });

  const density = qualityTiers[quality].scatterDensity;
  return batches.map(({ mesh, group }) => {
    const count = group.filter(({ rank }) => rank < density).length;
    return <primitive key={mesh.name} object={mesh} count={count} visible={count > 0} />;
  });
}
