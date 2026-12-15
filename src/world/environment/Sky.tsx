"use client";

import { useLayoutEffect, useMemo, useRef } from "react";
import {
  BackSide, Color, Fog, GLSL3, InstancedMesh, Mesh, Object3D, PerspectiveCamera, ShaderMaterial, SphereGeometry, Vector2,
  type Group,
} from "three";
import palette from "../../../art/palette/palette.json";
import { mergeModelGeometry } from "../assets/mergeModelGeometry";
import { useWorldModels } from "../assets/useWorldModels";
import { fogOffset } from "../engine/arrival";
import { qualityTiers, type QualityTier } from "../engine/quality";
import { atlasCell, atlasSampleUv, type Atlas } from "../materials/atlas";
import { setHorizon } from "../materials/horizon";
import { skyFragmentShader, skyVertexShader } from "../materials/sky.glsl";
import { exploreFogNear, type TimeOfDayPreset } from "./timeOfDay";
import type { Weather } from "./weather";
import { useSceneFrame } from "../engine/stage";

const clouds = ["/assets/gen/models/cloud_bank.glb"];
// Azimuth, elevation, scale and vertical squash. Breaks between banks leave open sky.
const cloudBelt = [
  [-173, 7, 3.2, 0.83], [-151, 3.5, 1.8, 0.65], [-136, 12, 4.1, 0.68],
  [-107, 6, 3.4, 0.9], [-89, 15, 2.7, 0.5], [-64, 4, 2.4, 0.73],
  [-46, 9.5, 3.8, 0.82], [-23, 3, 2.2, 0.6], [-8, 12, 3.8, 0.64],
  [15, 4.5, 3.3, 0.8], [38, 9, 3.6, 0.95], [67, 4, 2.1, 0.62],
  [82, 12, 3.9, 0.63], [106, 6, 3.2, 0.82], [133, 4, 2.6, 0.66],
  [151, 10.5, 3.9, 0.77], [165, 3, 1.5, 0.57],
] as const;
const radians = Math.PI / 180;
// The share of sky cells with a star at night (tune).
const starDensity = 0.12;

/** Retints the dome and the cloud banks for a time of day without rebuilding them. */
function setSky(dome: ShaderMaterial, clouds: ShaderMaterial, atlas: Atlas, { sky }: TimeOfDayPreset) {
  dome.uniforms.skyBands.value = sky.bands.map((name) => atlasSampleUv(atlas, name));
  setHorizon(dome, atlas, sky);
  clouds.uniforms.cloudRamp.value = sky.clouds.map((name) => atlasSampleUv(atlas, name));
}

/** Stars come out at night, thinning as cloud covers the sky. */
function showStars(dome: ShaderMaterial, { stars }: TimeOfDayPreset, overcast: number) {
  dome.uniforms.starDensity.value = stars ? starDensity * (1 - overcast) : 0;
}

export function Sky({ atlas, preset, weather, quality, reducedMotion }: {
  atlas: Atlas;
  preset: TimeOfDayPreset;
  weather?: Weather;
  quality: QualityTier;
  reducedMotion: () => boolean;
}) {
  const [{ scene: source }] = useWorldModels(clouds);
  const sky = useRef<Group>(null);
  const cloudLayer = useRef<InstancedMesh>(null);
  const backdrop = useMemo(() => new Color(palette.paper[3]), []);
  // The scene passes fog distances to shaders. Each atmosphere material samples its colour from the atlas.
  const fog = useMemo(() => new Fog(palette.sky[3], exploreFogNear, qualityTiers[quality].exploreFogFar), [quality]);
  const geometry = useMemo(() => new SphereGeometry(1, 16, 8), []);
  const skyMaterial = useMemo(() => new ShaderMaterial({
    glslVersion: GLSL3,
    vertexShader: skyVertexShader,
    fragmentShader: skyFragmentShader,
    side: BackSide,
    depthWrite: false,
    toneMapped: false,
    uniforms: {
      atlasTexture: { value: atlas.texture },
      // The time of day sets these in place below.
      skyBands: { value: [new Vector2(), new Vector2(), new Vector2(), new Vector2()] },
      horizonUv: { value: new Vector2() },
      distantSeaUv: { value: new Vector2() },
      starDensity: { value: 0 },
      starUv: { value: [atlasSampleUv(atlas, "foam_3"), atlasSampleUv(atlas, "emissive_3")] },
    },
  }), [atlas]);
  const banks = useMemo(() => {
    source.updateMatrixWorld(true);
    const meshes: Mesh[] = [];
    source.traverse((node) => {
      if (node instanceof Mesh) meshes.push(node);
    });
    const material = new ShaderMaterial({
      glslVersion: GLSL3,
      vertexShader: skyVertexShader,
      fragmentShader: skyFragmentShader,
      defines: { SKY_CLOUDS: 1 },
      toneMapped: false,
      uniforms: {
        atlasTexture: { value: atlas.texture },
        atlasCellScale: { value: atlas.cellSize / atlas.atlasSize },
        cloudBase: { value: new Vector2(...atlasCell(atlas, "cloud_0")) },
        cloudRamp: { value: [new Vector2(), new Vector2(), new Vector2(), new Vector2()] },
      },
    });
    const mesh = new InstancedMesh(mergeModelGeometry(meshes), material, cloudBelt.length);
    mesh.frustumCulled = false;
    mesh.renderOrder = -1;
    const transform = new Object3D();
    for (const [index, [bearing, elevation, scale, squash]] of cloudBelt.entries()) {
      const azimuth = bearing * radians;
      const radius = 84 + 10 * (index % 3);
      transform.position.set(Math.sin(azimuth) * radius, Math.tan(elevation * radians) * radius,
        Math.cos(azimuth) * radius);
      transform.rotation.y = azimuth + (index % 3 - 1) * 0.22;
      transform.scale.set(scale, scale * squash, scale * 0.67);
      transform.updateMatrix();
      mesh.setMatrixAt(index, transform.matrix);
    }
    return mesh;
  }, [atlas, source]);
  useLayoutEffect(() => setSky(skyMaterial, banks.material, atlas, preset), [atlas, banks, preset, skyMaterial]);
  useLayoutEffect(() => () => geometry.dispose(), [geometry]);
  useLayoutEffect(() => () => skyMaterial.dispose(), [skyMaterial]);
  useLayoutEffect(() => () => {
    banks.dispose();
    banks.geometry.dispose();
    banks.material.dispose();
  }, [banks]);

  useSceneFrame(({ camera, scene }, delta) => {
    const explore = camera instanceof PerspectiveCamera;
    scene.background = explore || camera.userData.pixelsPerUnit !== undefined ? null : backdrop;
    scene.fog = explore ? fog : null;
    const offset = fogOffset(camera);
    Object.assign(fog, { near: exploreFogNear + offset, far: qualityTiers[quality].exploreFogFar + offset });
    if (sky.current) sky.current.visible = explore;
    showStars(skyMaterial, preset, weather?.overcast ?? 0);
    if (explore && cloudLayer.current) {
      const rotation = cloudLayer.current.rotation;
      rotation.y = (rotation.y + Math.min(delta, 0.05) * 0.002 * (reducedMotion() ? 0.2 : 1)) % (2 * Math.PI);
    }
  }, -1);

  return (
    <group ref={sky}>
      <mesh geometry={geometry} material={skyMaterial} frustumCulled={false} renderOrder={-2} />
      <primitive ref={cloudLayer} object={banks} />
    </group>
  );
}
