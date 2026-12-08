"use client";

import { useFrame } from "@react-three/fiber";
import { useLayoutEffect, useMemo } from "react";
import {
  DoubleSide, DynamicDrawUsage, GLSL3, InstancedBufferAttribute, InstancedMesh, Matrix4, PlaneGeometry, ShaderMaterial,
  Sphere, Vector3,
} from "three";
import { cabin } from "../layout/world";
import { ambientSpriteFragment, ambientSpriteVertex } from "../materials/ambientSprite.glsl";
import { atlasSampleUv, type Atlas } from "../materials/atlas";
import type { RiverFall } from "../terrain/river";
import {
  advanceAmbience, ambientFrame, beamLength, beamQuads, campfirePuffs, flameTongues, flurry, flurryFlakes, mistVeils,
  sampleBeam, sampleButterfly, sampleCampfireSmoke, sampleFlame, sampleFlurry, sampleSmoke, sampleSpindrift,
  sampleSpray, smokePuffs, spindriftWisps, sprayPuffs,
} from "./ambientMotion";

// Smoke uses 0–1, butterflies 2–4, waterfall spray 5–6 and flames 7–11 from the outer edge to the core. The
// lighthouse beam reuses the two brightest. Snow wisps and flakes use 12–14, lilac shade to pink light.
const swatches = [
  "stone_2", "paper_2", "mustard_3", "roof_2", "log_0", "foam_1", "foam_3",
  "mustard_2", "emissive_0", "emissive_1", "emissive_2", "emissive_3",
  "snow_1", "snow_2", "snow_3",
];
/** The prevailing wind over the summit, toward the west-southwest: the plume streams beside the horn in the default view. */
const wind = new Vector3(-0.95, 0, 0.3).normalize();
const perFall = sprayPuffs + mistVeils;
const noFalls: readonly RiverFall[] = [];

type Position = readonly [number, number, number];

// The beam starts at the lamp glass and is widest at its far end.
const beamStart = 0.9;
const beamWidth = 3.6;
const beamOpacity = 0.55;
const up = new Vector3(0, 1, 0);

type Snow = { summit: Vector3; station: Vector3 };

function createSprites(
  atlas: Atlas, chimney: Vector3, origin: Position, falls: readonly RiverFall[], campfire: Vector3 | undefined,
  lamp: Vector3 | undefined, snow: Snow | undefined,
) {
  const sprayStart = smokePuffs + cabin.butterflies.length;
  const fireStart = sprayStart + falls.length * perFall;
  const beamSlot = fireStart + (campfire ? flameTongues + campfirePuffs : 0);
  const snowStart = beamSlot + (lamp ? beamQuads : 0);
  const count = snowStart + (snow ? spindriftWisps + flurryFlakes : 0);
  const geometry = new PlaneGeometry();
  const data = new InstancedBufferAttribute(new Float32Array(count * 2), 2).setUsage(DynamicDrawUsage);
  geometry.setAttribute("spriteData", data);
  const material = new ShaderMaterial({
    // The beam quads are seen from both sides.
    side: DoubleSide,
    glslVersion: GLSL3, vertexShader: ambientSpriteVertex, fragmentShader: ambientSpriteFragment,
    uniforms: {
      atlasTexture: { value: atlas.texture },
      spriteSwatches: { value: swatches.map((name) => atlasSampleUv(atlas, name)) },
    },
  });
  const mesh = new InstancedMesh(geometry, material, count);
  mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  // The billboards rotate in the shader. Bound their complete paths around the cabin and each fall.
  const bounds = new Sphere(new Vector3(...origin).add(new Vector3(0, 4, 0)), 12);
  for (const { x, z, surface, drop } of falls) bounds.union(new Sphere(new Vector3(x, surface + drop / 2, z), drop / 2 + 3));
  if (campfire) bounds.union(new Sphere(campfire.clone().add(new Vector3(0, 2, 0)), 4));
  if (lamp) bounds.union(new Sphere(lamp, beamStart + beamLength + 1));
  if (snow) {
    bounds.union(new Sphere(snow.summit.clone().addScaledVector(wind, 12), 20));
    bounds.union(new Sphere(snow.station.clone().add(new Vector3(0, flurry.height / 2, 0)), flurry.radius + flurry.height));
  }
  mesh.boundingSphere = bounds;
  mesh.renderOrder = 1;
  const matrix = new Matrix4();
  const along = new Vector3();
  const across = new Vector3();
  const normal = new Vector3();
  let time = 0;
  let frame = -1;
  let smokeFade = 0;

  return {
    mesh,
    update(delta: number, reduced: boolean, roofFade: number) {
      time = advanceAmbience(time, delta, reduced);
      const nextFrame = ambientFrame(time);
      if (nextFrame === frame && roofFade === smokeFade) return;
      frame = nextFrame;
      smokeFade = roofFade;

      for (let index = 0; index < smokePuffs; index++) {
        const { x, y, z, size, opacity } = sampleSmoke(frame, index);
        matrix.makeScale(size, size, 1).setPosition(chimney.x + x, chimney.y + y, chimney.z + z);
        mesh.setMatrixAt(index, matrix);
        data.setXY(index, 0, opacity * (1 - roofFade));
      }
      for (const [index, [x, y, z]] of cabin.butterflies.entries()) {
        const flight = sampleButterfly(frame, index);
        matrix.makeScale(0.64, 0.49, 1).setPosition(
          origin[0] + x + flight.x, origin[1] + y + flight.y, origin[2] + z + flight.z,
        );
        mesh.setMatrixAt(smokePuffs + index, matrix);
        data.setXY(smokePuffs + index, 1, flight.wings);
      }
      for (const [fallIndex, { x, z, surface, drop, flow: [flowX, flowZ] }] of falls.entries()) {
        for (let index = 0; index < perFall; index++) {
          const spray = sampleSpray(frame, index, drop);
          matrix.makeScale(spray.size, spray.size, 1).setPosition(
            x + flowX * spray.along - flowZ * spray.across,
            surface + spray.y,
            z + flowZ * spray.along + flowX * spray.across,
          );
          const slot = sprayStart + fallIndex * perFall + index;
          mesh.setMatrixAt(slot, matrix);
          data.setXY(slot, 2, spray.opacity);
        }
      }
      if (campfire) {
        for (let index = 0; index < flameTongues; index++) {
          const flame = sampleFlame(frame, index);
          matrix.makeScale(flame.width, flame.height, 1).setPosition(
            campfire.x + flame.x, campfire.y + flame.y, campfire.z + flame.z,
          );
          mesh.setMatrixAt(fireStart + index, matrix);
          data.setXY(fireStart + index, 3, flame.shape);
        }
        for (let index = 0; index < campfirePuffs; index++) {
          const { x, y, z, size, opacity } = sampleCampfireSmoke(frame, index);
          matrix.makeScale(size, size, 1).setPosition(campfire.x + x, campfire.y + y, campfire.z + z);
          const slot = fireStart + flameTongues + index;
          mesh.setMatrixAt(slot, matrix);
          data.setXY(slot, 0, opacity);
        }
      }
      if (lamp) {
        for (let index = 0; index < beamQuads; index++) {
          const { yaw, upright } = sampleBeam(frame, index);
          along.set(Math.cos(yaw), 0, -Math.sin(yaw));
          if (upright) across.copy(up);
          else across.set(Math.sin(yaw), 0, Math.cos(yaw));
          normal.crossVectors(along, across);
          matrix.makeBasis(along, across, normal).scale(normal.set(beamLength, beamWidth, 1)).setPosition(
            lamp.x + along.x * (beamStart + beamLength / 2), lamp.y, lamp.z + along.z * (beamStart + beamLength / 2),
          );
          mesh.setMatrixAt(beamSlot + index, matrix);
          data.setXY(beamSlot + index, 4, beamOpacity);
        }
      }
      if (snow) {
        const { summit, station } = snow;
        for (let index = 0; index < spindriftWisps; index++) {
          const wisp = sampleSpindrift(frame, index);
          matrix.makeScale(wisp.width, wisp.height, 1).setPosition(
            summit.x + wind.x * wisp.along - wind.z * wisp.across,
            summit.y + wisp.y,
            summit.z + wind.z * wisp.along + wind.x * wisp.across,
          );
          mesh.setMatrixAt(snowStart + index, matrix);
          data.setXY(snowStart + index, 5, wisp.opacity);
        }
        for (let index = 0; index < flurryFlakes; index++) {
          const { x, y, z, size } = sampleFlurry(frame, index);
          matrix.makeScale(size, size, 1).setPosition(station.x + x, station.y + y, station.z + z);
          mesh.setMatrixAt(snowStart + spindriftWisps + index, matrix);
          data.setXY(snowStart + spindriftWisps + index, 6, 1);
        }
      }
      mesh.instanceMatrix.needsUpdate = data.needsUpdate = true;
    },
    dispose() {
      mesh.dispose();
      geometry.dispose();
      material.dispose();
    },
  };
}

/**
 * Every ambient sprite on the island in one batch: chimney smoke, butterflies, waterfall spray, the campfire, the
 * lighthouse beam, and snow blowing off the summit and falling around the top station.
 */
export function Ambience({ atlas, chimney, origin, falls = noFalls, campfire, lamp, snow, reducedMotion, roofFade }: {
  atlas: Atlas;
  chimney: Vector3;
  origin: Position;
  falls?: readonly RiverFall[];
  campfire?: Vector3;
  lamp?: Vector3;
  snow?: Snow;
  reducedMotion: () => boolean;
  roofFade?: () => number;
}) {
  const sprites = useMemo(
    () => createSprites(atlas, chimney, origin, falls, campfire, lamp, snow),
    [atlas, chimney, origin, falls, campfire, lamp, snow],
  );
  useLayoutEffect(() => sprites.dispose, [sprites]);

  useFrame((_, delta) => {
    sprites.update(delta, reducedMotion(), roofFade?.() ?? 0);
  });

  return <primitive object={sprites.mesh} />;
}
