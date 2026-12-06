"use client";

import { useLayoutEffect, useMemo } from "react";
import { BufferAttribute, BufferGeometry } from "three";
import type { TimeOfDayPreset } from "../environment/timeOfDay";
import type { Atlas } from "../materials/atlas";
import { createWorldMaterial } from "../materials/worldMaterial";
import type { HeightField } from "./heightField";
import type { IslandDefinition } from "./islandDef";
import { buildPathPositions } from "./paths";

function createTerrainGeometry({ min, size, spacing, samples }: HeightField) {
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
  geometry.setIndex(new BufferAttribute(indices.slice(0, face), 1));
  return geometry;
}

export function Terrain({ atlas, field, definition, preset }: {
  atlas: Atlas;
  field: HeightField;
  definition: IslandDefinition;
  preset: TimeOfDayPreset;
}) {
  const terrain = useMemo(() => createTerrainGeometry(field), [field]);
  const paths = useMemo(() => {
    const positions = buildPathPositions(field, definition.paths);
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(positions, 3));
    // Both meshes share WorldMaterial. The UV marker selects the trail's surface tiles.
    geometry.setAttribute("uv", new BufferAttribute(new Float32Array(positions.length / 3 * 2).fill(1), 2));
    return geometry;
  }, [field, definition.paths]);
  const material = useMemo(() => createWorldMaterial(atlas, {
    swatch: preset.sky.bands[0],
    heights: [0, 34],
    shadowTint: preset.shadowTint,
    terrain: { southness: definition.beach.southness, peak: definition.peak.center, snowLine: definition.peak.snowLine },
  }), [atlas, definition.beach.southness, definition.peak, preset.shadowTint, preset.sky]);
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
