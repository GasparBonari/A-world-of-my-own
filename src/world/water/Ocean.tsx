"use client";

import { useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  BufferAttribute, BufferGeometry, DataTexture, DynamicDrawUsage, FloatType, GLSL3, RGFormat, ShaderMaterial,
  UniformsLib, UniformsUtils, Vector2, Vector4, type Mesh,
} from "three";
import type { QualityTier } from "../engine/quality";
import { islandExploreFar, type TimeOfDayPreset } from "../environment/timeOfDay";
import type { Weather } from "../environment/weather";
import { atlasSampleUv, type Atlas } from "../materials/atlas";
import { setHorizon } from "../materials/horizon";
import { waterFragmentShader, waterVertexShader } from "../materials/water.glsl";
import type { HeightField } from "../terrain/heightField";
import { surfRoar, type SurfBreakDef } from "./surfBreak";
import { fillSurf, oceanMesh, surfGrid, surfPatchHeight, surfStride } from "./surfPatch";
import { bakeOceanHeight } from "./oceanHeight";
import { useSceneFrame } from "../engine/stage";
import { seaAudio } from "../../state/seaAudio";
import { createSeaClock } from "./seaClock";

const swatches = ["water_0", "water_1", "water_2", "water_3", "foam_0", "foam_2", "outline_0"];
/** Surf patch vertex spacing (X, Z): Low trades wave detail for its triangle budget. */
const surfSteps = { low: [2.25, 1.25], medium: [1.5, 0.75], high: [1.5, 0.75] } as const;

export function Ocean({ atlas, field, surf, preset, quality, reducedMotion, clock, bindHeight, weather }: {
  atlas: Atlas;
  field: HeightField;
  surf: SurfBreakDef;
  preset: TimeOfDayPreset;
  quality: QualityTier;
  reducedMotion: () => boolean;
  clock?: ReturnType<typeof createSeaClock>;
  bindHeight?: (sample: ((x: number, z: number) => number) | null) => void;
  /** The island's weather, read each frame for rain rings (Low has none). */
  weather?: Weather;
}) {
  const swell = quality === "high";
  const [previewClock] = useState(createSeaClock);
  const seaClock = clock ?? previewClock;
  const mesh = useRef<Mesh<BufferGeometry, ShaderMaterial>>(null);
  const heightTexture = useMemo(() => {
    // Float texels preserve the mesh heights on both sides of sea level.
    const texture = new DataTexture(bakeOceanHeight(field), field.size, field.size, RGFormat, FloatType);
    texture.needsUpdate = true;
    return texture;
  }, [field]);
  const grid = useMemo(() => surfGrid(surf, surfSteps[quality], field.surfaceHeightAt), [field, quality, surf]);
  const geometry = useMemo(() => {
    // Cover the corners of the explore frustum from either end of the island.
    const span = 2 * (-field.min + islandExploreFar * 1.5);
    const { positions, indices } = oceanMesh(span, swell ? 96 : 1, grid);
    const geometry = new BufferGeometry();
    geometry.setAttribute("position", new BufferAttribute(positions, 3));
    geometry.setAttribute("surf", new BufferAttribute(new Float32Array(positions.length / 3 * surfStride), surfStride)
      .setUsage(DynamicDrawUsage));
    geometry.setIndex(new BufferAttribute(indices, 1));
    geometry.computeBoundingSphere();
    return geometry;
  }, [field, grid, swell]);
  const material = useMemo(() => new ShaderMaterial({
    glslVersion: GLSL3,
    vertexShader: waterVertexShader,
    fragmentShader: waterFragmentShader,
    fog: true,
    toneMapped: false,
    defines: {
      ...(quality !== "low" ? { OCEAN_FOAM: 1 } : {}),
      ...(swell ? { OCEAN_SWELL: 1 } : {}),
    },
    uniforms: {
      ...UniformsUtils.clone(UniformsLib.fog),
      atlasTexture: { value: atlas.texture },
      swatchUv: { value: swatches.map((name) => atlasSampleUv(atlas, name)) },
      // Set by the time of day below, without rebuilding the material.
      horizonUv: { value: new Vector2() },
      distantSeaUv: { value: new Vector2() },
      heightTexture: { value: heightTexture },
      gridMin: { value: field.min },
      gridSpacing: { value: field.spacing },
      texelsPerMetre: { value: atlas.cellSize },
      waterTime: { value: 0 },
      rain: { value: 0 },
      rainTime: { value: 0 },
      surfArea: { value: new Vector4(surf.area.x[0], surf.area.x[1], surf.area.z[0], surf.area.z[1]) },
    },
  }), [atlas, field, heightTexture, quality, surf, swell]);
  useLayoutEffect(() => setHorizon(material, atlas, preset.sky), [atlas, material, preset.sky]);
  useLayoutEffect(() => () => heightTexture.dispose(), [heightTexture]);
  useLayoutEffect(() => () => geometry.dispose(), [geometry]);
  useLayoutEffect(() => () => material.dispose(), [material]);
  useLayoutEffect(() => {
    if (!bindHeight) return;
    const lifts = geometry.getAttribute("surf").array as Float32Array;
    bindHeight((x, z) => surfPatchHeight(grid, lifts, x, z, swell ? seaClock.read() : undefined));
    return () => bindHeight(null);
  }, [bindHeight, geometry, grid, seaClock, swell]);

  useSceneFrame((_, delta) => {
    if (!mesh.current) return;
    // Accumulate at the preferred rate so switching motion settings keeps the current phase.
    const time = seaClock.advance(delta, reducedMotion());
    const { geometry, material } = mesh.current;
    material.uniforms.waterTime.value = time;
    const rain = weather?.rain ?? 0;
    material.uniforms.rain.value = rain;
    // Rings hold with reduced motion, like the rain.
    if (rain > 0 && !reducedMotion()) material.uniforms.rainTime.value = (material.uniforms.rainTime.value + Math.min(delta, 0.1)) % 1000;
    // The surf break moves on every tier: it is the island's sea, and later the surf game's.
    const attribute = geometry.getAttribute("surf") as BufferAttribute;
    fillSurf(surf, grid, time, field.surfaceHeightAt, attribute.array as Float32Array);
    attribute.clearUpdateRanges();
    attribute.addUpdateRange(0, grid.cols * grid.rows * surfStride);
    attribute.needsUpdate = true;
    seaAudio.surf = surfRoar(surf, time, (z) => Math.max(0, -field.surfaceHeightAt(surf.peak[0], z)));
  }, -4);

  return <mesh ref={mesh} geometry={geometry} material={material} />;
}
