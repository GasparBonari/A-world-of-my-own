"use client";

import { useLayoutEffect, useMemo } from "react";
import { DirectionalLight, Matrix4, Vector3, type Frustum } from "three";
import type { TimeOfDayPreset } from "./timeOfDay";
import { useSceneFrame } from "../engine/stage";

const shadowHalfSpan = 20;
const shadowMapSize = 1024;
const shadowTexel = 2 * shadowHalfSpan / shadowMapSize;

function createSun(preset: TimeOfDayPreset) {
  const light = new DirectionalLight(preset.sunColor, preset.sunIntensity);
  const offset = new Vector3(...preset.sunDir).setLength(50);
  const { shadow } = light;
  const camera = shadow.camera;
  light.castShadow = true;
  shadow.mapSize.setScalar(shadowMapSize);
  shadow.bias = -0.00015;
  camera.left = camera.bottom = -shadowHalfSpan;
  camera.right = camera.top = shadowHalfSpan;
  camera.far = 100;
  camera.updateProjectionMatrix();

  const basis = new Matrix4().lookAt(offset, light.target.position, camera.up);
  const right = new Vector3().setFromMatrixColumn(basis, 0);
  const up = new Vector3().setFromMatrixColumn(basis, 1);
  return { light, offset, right, up };
}

export function Sun({ preset, focus, updateShadowBatch }: {
  preset: TimeOfDayPreset;
  focus: Vector3;
  updateShadowBatch?: (frustum: Frustum) => void;
}) {
  const { light, offset, right, up } = useMemo(() => createSun(preset), [preset]);
  useLayoutEffect(() => () => light.dispose(), [light]);

  useSceneFrame(() => {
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
  }, -1);

  return (
    <>
      <primitive object={light} />
      <primitive object={light.target} />
      <hemisphereLight args={[preset.ambientSky, preset.ambientGround, preset.ambientIntensity]} />
    </>
  );
}
