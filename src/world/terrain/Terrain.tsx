"use client";

import { useLayoutEffect, useMemo } from "react";
import { BufferAttribute, BufferGeometry } from "three";
import type { TimeOfDayPreset } from "../environment/timeOfDay";
import type { Atlas } from "../materials/atlas";
import { createWorldMaterial, setWorldLighting } from "../materials/worldMaterial";
import { smoothTerrainUp, terrainRidges, type HeightField } from "./heightField";
import type { IslandDefinition } from "./islandDef";
import { buildPathPositions } from "./paths";
import { groveAt } from "./scatter";

function createTerrainGeometry({ min, size, spacing, samples }: HeightField, up: Float32Array, ridges: Float32Array, seed: number) {
  const positions = new Float32Array(samples.length * 3);
  const indices = new Uint32Array((size - 1) ** 2 * 6);
  let face = 0;
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const nw = row * size + col;
      positions.set([min + col * spacing, samples[nw], min + row * spacing], nw * 3);
      if (row === size - 1 || col === size - 1) continue;
      const ne = nw + 1;
      const sw = nw + size;
      const se = sw + 1;
      // The ocean is opaque and its highest-quality trough only reaches -0.12 m.
      if (Math.max(samples[nw], samples[sw], samples[ne]) >= -0.15) {
        indices.set([nw, sw, ne], face);
        face += 3;
      }
      if (Math.max(samples[ne], samples[sw], samples[se]) >= -0.15) {
        indices.set([ne, sw, se], face);
        face += 3;
      }
    }
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new BufferAttribute(new Float32Array(samples.length * 2), 2));
  // Slope and ridges for choosing the ground type. Lighting keeps the flat-shaded faces.
  geometry.setAttribute("terrainUp", new BufferAttribute(up, 1));
  geometry.setAttribute("terrainRidge", new BufferAttribute(ridges, 1));
  // The scatter's grove mask, so forest floor shows under the groves.
  const grove = new Float32Array(samples.length);
  for (let index = 0; index < grove.length; index++) grove[index] = groveAt(seed, positions[index * 3], positions[index * 3 + 2]);
  geometry.setAttribute("terrainGrove", new BufferAttribute(grove, 1));
  geometry.setIndex(new BufferAttribute(indices.slice(0, face), 1));
  return geometry;
}

export function Terrain({ atlas, field, definition, preset }: {
  atlas: Atlas;
  field: HeightField;
  definition: IslandDefinition;
  preset: TimeOfDayPreset;
}) {
  const up = useMemo(() => smoothTerrainUp(field), [field]);
  const terrain = useMemo(() => createTerrainGeometry(field, up.vertices, terrainRidges(field).vertices, definition.seed),
    [field, up, definition.seed]);
  const paths = useMemo(() => {
    const { positions, insets } = buildPathPositions(field, definition.paths, definition.seed);
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(positions, 3));
    const pathUp = new Float32Array(positions.length / 3);
    for (let index = 0; index < pathUp.length; index++) {
      pathUp[index] = up.at(positions[index * 3], positions[index * 3 + 2]);
    }
    geometry.setAttribute("terrainUp", new BufferAttribute(pathUp, 1));
    // Trails take their own tiles before the snow rules, so their ridge stays flat.
    geometry.setAttribute("terrainRidge", new BufferAttribute(new Float32Array(pathUp.length), 1));
    geometry.setAttribute("terrainGrove", new BufferAttribute(new Float32Array(pathUp.length), 1));
    // Both meshes share WorldMaterial. A UV x of 1 marks the trail; y carries each vertex's inset from the edge.
    const uv = new Float32Array(positions.length / 3 * 2);
    for (let index = 0; index < insets.length; index++) uv.set([1, insets[index]], index * 2);
    geometry.setAttribute("uv", new BufferAttribute(uv, 2));
    return geometry;
  }, [field, definition.paths, definition.seed, up]);
  const material = useMemo(() => createWorldMaterial(atlas, {
    heights: [0, 34],
    terrain: { southness: definition.beach.southness, peak: definition.peak.center, snowLine: definition.peak.snowLine },
  }), [atlas, definition.beach.southness, definition.peak]);
  useLayoutEffect(() => setWorldLighting(material, atlas, {
    swatch: preset.sky.bands[0], shadowTint: preset.shadowTint, glint: preset.glint,
  }), [atlas, material, preset]);
  useLayoutEffect(() => () => terrain.dispose(), [terrain]);
  useLayoutEffect(() => () => paths.dispose(), [paths]);
  useLayoutEffect(() => () => material.dispose(), [material]);

  return (
    <>
      <mesh geometry={terrain} material={material} castShadow receiveShadow />
      <mesh geometry={paths} material={material} receiveShadow />
    </>
  );
}
