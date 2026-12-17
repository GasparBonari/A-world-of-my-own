"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import {
  BufferAttribute, BufferGeometry, DataTexture, FloatType, GLSL3, RGFormat, ShaderMaterial, UniformsLib, UniformsUtils,
  Vector2,
  type Mesh,
} from "three";
import type { QualityTier } from "../engine/quality";
import type { TimeOfDayPreset } from "../environment/timeOfDay";
import { atlasSampleUv, type Atlas } from "../materials/atlas";
import { setHorizon } from "../materials/horizon";
import { riverFragmentShader, riverVertexShader } from "../materials/river.glsl";
import type { HeightField } from "../terrain/heightField";
import type { Rivers } from "../terrain/river";
import { bakeOceanHeight } from "./oceanHeight";
import { buildRiverMesh } from "./riverMesh";
import { useSceneFrame } from "../engine/stage";

const swatches = ["water_0", "water_1", "water_2", "water_3", "foam_0", "foam_2"];

export function River({ atlas, field, rivers, preset, quality, reducedMotion }: {
  atlas: Atlas;
  field: HeightField;
  rivers: Rivers;
  preset: TimeOfDayPreset;
  quality: QualityTier;
  reducedMotion: () => boolean;
}) {
  const mesh = useRef<Mesh<BufferGeometry, ShaderMaterial>>(null);
  const time = useRef(0);
  const geometry = useMemo(() => {
    const { positions, flow, indices } = buildRiverMesh(field, rivers);
    const result = new BufferGeometry();
    result.setAttribute("position", new BufferAttribute(positions, 3));
    result.setAttribute("riverFlow", new BufferAttribute(flow, 3));
    result.setIndex(new BufferAttribute(indices, 1));
    result.computeBoundingSphere();
    return result;
  }, [field, rivers]);
  const heightTexture = useMemo(() => {
    const texture = new DataTexture(bakeOceanHeight(field), field.size, field.size, RGFormat, FloatType);
    texture.needsUpdate = true;
    return texture;
  }, [field]);
  const material = useMemo(() => new ShaderMaterial({
    glslVersion: GLSL3,
    vertexShader: riverVertexShader,
    fragmentShader: riverFragmentShader,
    fog: true,
    toneMapped: false,
    defines: quality !== "low" ? { RIVER_DETAIL: 1 } : {},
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
    },
  }), [atlas, field, heightTexture, quality]);
  useLayoutEffect(() => setHorizon(material, atlas, preset.sky), [atlas, material, preset.sky]);
  useLayoutEffect(() => () => geometry.dispose(), [geometry]);
  useLayoutEffect(() => () => heightTexture.dispose(), [heightTexture]);
  useLayoutEffect(() => () => material.dispose(), [material]);

  useSceneFrame((_, delta) => {
    if (!mesh.current) return;
    // Same clock rule as the ocean: reduced motion keeps the phase and runs at one fifth speed.
    time.current += Math.min(delta, 0.05) * (reducedMotion() ? 0.2 : 1);
    mesh.current.material.uniforms.waterTime.value = time.current;
  });

  return <mesh ref={mesh} geometry={geometry} material={material} />;
}
