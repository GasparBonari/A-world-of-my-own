"use client";

import { useLayoutEffect, useMemo } from "react";
import { DirectionalLight, HemisphereLight, Matrix4, Vector3, type Frustum } from "three";
import type { TimeOfDayPreset } from "./timeOfDay";
import type { Weather } from "./weather";
import { useSceneFrame } from "../engine/stage";

const shadowHalfSpan = 20;
const shadowMapSize = 1024;
const shadowTexel = 2 * shadowHalfSpan / shadowMapSize;
const origin = new Vector3();

/** One sun for the scene's life: a new time of day moves and recolours it, keeping its shadow map. */
function createSun() {
  const light = new DirectionalLight();
  const hemisphere = new HemisphereLight();
  const { shadow } = light;
  const camera = shadow.camera;
  light.castShadow = true;
  shadow.mapSize.setScalar(shadowMapSize);
  shadow.bias = -0.00015;
  camera.left = camera.bottom = -shadowHalfSpan;
  camera.right = camera.top = shadowHalfSpan;
  camera.far = 100;
  camera.updateProjectionMatrix();
  const offset = new Vector3();
  const right = new Vector3();
  const up = new Vector3();
  const basis = new Matrix4();
  let shown = { sun: 0, sky: 0 };

  return {
    light,
    hemisphere,
    setPreset(preset: TimeOfDayPreset) {
      light.color.set(preset.sunColor);
      shown = { sun: preset.sunIntensity, sky: preset.ambientIntensity };
      offset.set(...preset.sunDir).setLength(50);
      basis.lookAt(offset, origin, camera.up);
      right.setFromMatrixColumn(basis, 0);
      up.setFromMatrixColumn(basis, 1);
      hemisphere.color.set(preset.ambientSky);
      hemisphere.groundColor.set(preset.ambientGround);
    },
    /** Cloud cover softens the sun into the sky's light, so shadows fade as it greys. */
    setOvercast(overcast: number) {
      light.intensity = shown.sun * (1 - 0.65 * overcast);
      hemisphere.intensity = shown.sky * (1 + 0.35 * overcast);
    },
    follow(focus: Vector3, updateShadowBatch?: (frustum: Frustum) => void) {
      // Keep the map's texels anchored in light space as its coverage moves.
      const x = focus.dot(right) / shadowTexel;
      const y = focus.dot(up) / shadowTexel;
      light.target.position.copy(focus)
        .addScaledVector(right, (Math.round(x) - x) * shadowTexel)
        .addScaledVector(up, (Math.round(y) - y) * shadowTexel);
      light.position.copy(light.target.position).add(offset);
      if (updateShadowBatch) {
        light.updateMatrixWorld();
        light.target.updateMatrixWorld();
        light.shadow.updateMatrices(light);
        updateShadowBatch(light.shadow.getFrustum());
      }
    },
    dispose() {
      light.dispose();
      hemisphere.dispose();
    },
  };
}

export function Sun({ preset, weather, focus, updateShadowBatch }: {
  preset: TimeOfDayPreset;
  weather?: Weather;
  focus: Vector3;
  updateShadowBatch?: (frustum: Frustum) => void;
}) {
  const sun = useMemo(() => createSun(), []);
  useLayoutEffect(() => sun.dispose, [sun]);
  useLayoutEffect(() => sun.setPreset(preset), [sun, preset]);
  useSceneFrame(() => {
    sun.setOvercast(weather?.overcast ?? 0);
    sun.follow(focus, updateShadowBatch);
  }, -1);

  return (
    <>
      <primitive object={sun.light} />
      <primitive object={sun.light.target} />
      <primitive object={sun.hemisphere} />
    </>
  );
}
