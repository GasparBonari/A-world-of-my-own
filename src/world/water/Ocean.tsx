"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import {
  DataTexture, FloatType, GLSL3, PlaneGeometry, RGFormat, ShaderMaterial, UniformsLib, UniformsUtils,
  type Mesh,
} from "three";
import type { QualityTier } from "../engine/quality";
import { islandExploreFar, type TimeOfDayPreset } from "../environment/timeOfDay";
import { atlasSampleUv, type Atlas } from "../materials/atlas";
import { waterFragmentShader, waterVertexShader } from "../materials/water.glsl";
import type { HeightField } from "../terrain/heightField";
import { bakeOceanHeight } from "./oceanHeight";
import { useSceneFrame } from "../engine/stage";

const swatches = ["water_0", "water_1", "water_2", "water_3", "foam_0", "foam_2"];

export function Ocean({ atlas, field, preset, quality, reducedMotion }: {
  atlas: Atlas;
  field: HeightField;
  preset: TimeOfDayPreset;
  quality: QualityTier;
  reducedMotion: () => boolean;
}) {
  const swell = quality === "high";
  const mesh = useRef<Mesh<PlaneGeometry, ShaderMaterial>>(null);
  const time = useRef(0);
  const heightTexture = useMemo(() => {
    // Float texels preserve the mesh heights on both sides of sea level.
    const texture = new DataTexture(bakeOceanHeight(field), field.size, field.size, RGFormat, FloatType);
    texture.needsUpdate = true;
    return texture;
  }, [field]);
  const geometry = useMemo(() => {
    // Cover the corners of the explore frustum from either end of the island.
    const span = 2 * (-field.min + islandExploreFar * 1.5);
    const segments = swell ? 96 : 1;
    return new PlaneGeometry(span, span, segments, segments).rotateX(-Math.PI / 2);
  }, [field, swell]);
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
      horizonUv: { value: atlasSampleUv(atlas, preset.sky.bands[0]) },
      distantSeaUv: { value: atlasSampleUv(atlas, preset.sky.distantSea) },
      heightTexture: { value: heightTexture },
      gridMin: { value: field.min },
      gridSpacing: { value: field.spacing },
      texelsPerMetre: { value: atlas.cellSize },
      waterTime: { value: 0 },
    },
  }), [atlas, field, heightTexture, preset.sky, quality, swell]);
  useLayoutEffect(() => () => heightTexture.dispose(), [heightTexture]);
  useLayoutEffect(() => () => geometry.dispose(), [geometry]);
  useLayoutEffect(() => () => material.dispose(), [material]);

  useSceneFrame((_, delta) => {
    if (!mesh.current || quality === "low") return;
    // Accumulate at the preferred rate so switching motion settings keeps the current phase.
    time.current += Math.min(delta, 0.05) * (reducedMotion() ? 0.2 : 1);
    mesh.current.material.uniforms.waterTime.value = time.current;
  });

  return <mesh ref={mesh} geometry={geometry} material={material} />;
}
