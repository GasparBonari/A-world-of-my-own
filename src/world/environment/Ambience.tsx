"use client";

import { useLayoutEffect, useMemo } from "react";
import {
  DoubleSide, DynamicDrawUsage, GLSL3, InstancedBufferAttribute, InstancedMesh, Matrix4, PlaneGeometry, ShaderMaterial,
  Sphere, Vector2, Vector3,
} from "three";
import { usePlayerStore } from "../../state/playerStore";
import { useWorldStore } from "../../state/worldStore";
import { eggs } from "../interaction/eggs";
import { cabin, type AmbientPlaces } from "../layout/world";
import { ambientSpriteFragment, ambientSpriteVertex } from "../materials/ambientSprite.glsl";
import { atlasSampleUv, type Atlas } from "../materials/atlas";
import type { RiverFall } from "../terrain/river";
import {
  advanceAmbience, ambientFrame, beamLength, beamQuads, campfirePuffs, campfireSparks, firefliesPerSwarm, flameTongues,
  flockBirds, gullsPerFlock, leavesPerTree, mistVeils, sampleBeam, sampleButterfly, sampleCampfireSmoke,
  sampleDragonfly, sampleFirefly, sampleFlame, sampleFlock, sampleGull, sampleLeaf, sampleLeap,
  sampleRaptor, sampleSmoke, sampleSnowfall, sampleSpark, sampleSpray, sampleSummitCloud, sampleSurf, smokePuffs,
  spriteFps, sprayPuffs, surfPuffs,
} from "./ambientMotion";
import {
  clearFootsteps, createFootsteps, dustPuffs, footprints, printOpacity, samplePuff, stepFootsteps, type Footing,
} from "./footsteps";
import { useSceneFrame } from "../engine/stage";
import type { TimeOfDayPreset } from "./timeOfDay";
import { sampleRain, type Weather } from "./weather";

// Each sprite kind's colours, by index into this list (ambientSprite.glsl.ts): smoke 0–1, butterflies 2–4, spray
// 5–6, flames 7–11 from the outer edge to the core (the beam, fireflies and sparks reuse the brightest), snow 13–14,
// gulls 15–17, the dark birds 18, silver fish 19 and 6, red dragonflies 3, 6 and 18, golden leaves 2 and 7, and summit
// clouds 12, 20 and 21 from belly to lit top, snow shade 22 under flakes, footstep dust 23–24, footprints 25, and
// raindrops 26–27 from tail to head.
const swatches = [
  "stone_2", "paper_2", "mustard_3", "roof_2", "log_0", "foam_1", "foam_3",
  "mustard_2", "emissive_0", "emissive_1", "emissive_2", "emissive_3",
  "cloud_1", "snow_2", "snow_3",
  "paper_3", "stone_2", "stone_0", "wood_0", "metal_2",
  "cloud_2", "cloud_3", "snow_1", "sand_1", "sand_2", "sand_0", "azure_2", "azure_3",
];
// The summit clouds' entries take the time of day's cloud ramp (TimeOfDayPreset.sky.clouds 1–3).
const summitCloudSwatches = [12, 20, 21] as const;
/** Sprite kinds, matched in ambientSprite.glsl.ts. */
const kind = {
  smoke: 0, butterfly: 1, spray: 2, flame: 3, beam: 4, cloud: 5, flake: 6, gull: 7, bird: 8, fish: 9, firefly: 10,
  dragonfly: 11, leaf: 12, spark: 13, dust: 14, print: 15, rain: 16,
} as const;
// A streak's width and length in metres: about a texel wide in the diorama, and a frame's fall long.
const rainWidth = 0.07;
const rainLength = 0.75;
const noFalls: readonly RiverFall[] = [];

type Position = readonly [number, number, number];
/** A run of sprites of one kind: `write` places sprite `index` in `matrix` and returns its value (0 hides it). */
type Emitter = { kind: number; count: number; write(frame: number, index: number, matrix: Matrix4): number };

// The beam starts at the lamp glass and is widest at its far end.
const beamStart = 0.9;
const beamWidth = 3.6;
const beamOpacity = 0.55;
const up = new Vector3(0, 1, 0);
const along = new Vector3();
const across = new Vector3();
const normal = new Vector3();

function billboard(matrix: Matrix4, x: number, y: number, z: number, width: number, height = width) {
  matrix.makeScale(width, height, 1).setPosition(x, y, z);
}

function hidden(matrix: Matrix4) {
  matrix.makeScale(0, 0, 0);
  return 0;
}

function createSprites(
  atlas: Atlas, chimney: Vector3, origin: Position, falls: readonly RiverFall[], campfire: Vector3 | undefined,
  lamp: Vector3 | undefined, life: AmbientPlaces | undefined, cottageChimney: Vector3 | undefined,
  footing: Footing | undefined, rainDrops: number,
) {
  let roofFade = 0;
  let fireflies = false;
  let rain = 0;
  const player = { x: 0, y: 0, z: 0 };
  const [windX, windZ] = life?.summit.wind ?? [1, 0];
  // The billboards turn in the shader, so the batch is bounded by each emitter's whole path.
  const bounds = new Sphere(new Vector3(...origin).add(new Vector3(0, 4, 0)), 12);
  const cover = ([x, y, z]: Position, radius: number) => bounds.union(new Sphere(new Vector3(x, y, z), radius));
  const each = <T,>(places: readonly T[], perPlace: number, kindOf: number,
    write: (place: T, frame: number, index: number, matrix: Matrix4) => number): Emitter => ({
    kind: kindOf, count: places.length * perPlace,
    write: (frame, index, matrix) => write(places[Math.floor(index / perPlace)], frame, index, matrix),
  });
  const smokeAt = (at: Vector3, fade: () => number) => each([at], smokePuffs, kind.smoke, (place, frame, index, matrix) => {
    const { x, y, z, size, opacity } = sampleSmoke(frame, index);
    billboard(matrix, place.x + x, place.y + y, place.z + z, size);
    return opacity * fade();
  });

  const emitters: Emitter[] = [
    smokeAt(chimney, () => 1 - roofFade),
    each(cabin.butterflies, 1, kind.butterfly, ([x, y, z], frame, index, matrix) => {
      const flight = sampleButterfly(frame, index);
      billboard(matrix, origin[0] + x + flight.x, origin[1] + y + flight.y, origin[2] + z + flight.z, 0.64, 0.49);
      return flight.wings;
    }),
    each(falls, sprayPuffs + mistVeils, kind.spray, ({ x, z, surface, drop, flow: [flowX, flowZ] }, frame, index, matrix) => {
      const spray = sampleSpray(frame, index % (sprayPuffs + mistVeils), drop);
      billboard(matrix, x + flowX * spray.along - flowZ * spray.across, surface + spray.y,
        z + flowZ * spray.along + flowX * spray.across, spray.size);
      return spray.opacity;
    }),
  ];
  for (const { x, z, surface, drop } of falls) cover([x, surface + drop / 2, z], drop / 2 + 3);

  if (campfire) {
    const fire = [campfire];
    cover([campfire.x, campfire.y + 2, campfire.z], 4);
    emitters.push(
      each(fire, flameTongues, kind.flame, (at, frame, index, matrix) => {
        const flame = sampleFlame(frame, index);
        billboard(matrix, at.x + flame.x, at.y + flame.y, at.z + flame.z, flame.width, flame.height);
        return flame.shape;
      }),
      each(fire, campfirePuffs, kind.smoke, (at, frame, index, matrix) => {
        const { x, y, z, size, opacity } = sampleCampfireSmoke(frame, index);
        billboard(matrix, at.x + x, at.y + y, at.z + z, size);
        return opacity;
      }),
      each(fire, campfireSparks, kind.spark, (at, frame, index, matrix) => {
        const { x, y, z, heat } = sampleSpark(frame, index);
        billboard(matrix, at.x + x, at.y + y, at.z + z, 0.09);
        return heat;
      }),
    );
  }
  if (lamp) {
    cover(lamp.toArray(), beamStart + beamLength + 1);
    emitters.push(each([lamp], beamQuads, kind.beam, (at, frame, index, matrix) => {
      const { yaw, upright } = sampleBeam(frame, index);
      along.set(Math.cos(yaw), 0, -Math.sin(yaw));
      if (upright) across.copy(up);
      else across.set(Math.sin(yaw), 0, Math.cos(yaw));
      normal.crossVectors(along, across);
      matrix.makeBasis(along, across, normal).scale(normal.set(beamLength, beamWidth, 1)).setPosition(
        at.x + along.x * (beamStart + beamLength / 2), at.y, at.z + along.z * (beamStart + beamLength / 2),
      );
      // Signalling the ships (10.8) blinks the beam in Morse. Blinking is motion: with reduced motion the note alone
      // carries the message.
      if (!calm && eggs.beam(performance.now() / 1000, spriteFps) === false) return hidden(matrix);
      return beamOpacity;
    }));
  }
  if (cottageChimney) {
    cover(cottageChimney.toArray(), 5);
    emitters.push(smokeAt(cottageChimney, () => 1));
  }
  if (life) {
    // Small life spreads over the whole island and its waters.
    cover([0, 30, 0], 200);
    const flockFrom = new Vector3(...life.flock.from);
    const flockPath = new Vector3(...life.flock.to).sub(flockFrom);
    const flockSide = new Vector3(-flockPath.z, 0, flockPath.x).normalize();
    const flockAhead = flockPath.clone().normalize();
    const { clouds } = life.summit;
    const flakes = clouds.flatMap(({ flakes: column }, cloud) => column.map((flake) => ({ ...flake, cloud })));
    emitters.push(
      each(clouds, 1, kind.cloud, ({ at: [x, y, z], width }, frame, index, matrix) => {
        const cloud = sampleSummitCloud(frame, index, clouds.length);
        const wide = width * cloud.scale;
        billboard(matrix, x + windX * cloud.drift, y + cloud.y, z + windZ * cloud.drift, wide, wide * 0.28);
        // The whole part picks one of three cloud shapes; the fraction is the opacity.
        return index % 3 + Math.min(cloud.opacity, 0.999);
      }),
      // Snow falls only from a cloud: a flake leaves only while its column is under the cloud as it was then, so
      // a shrinking cloud stops snowing at its edge first.
      each(flakes, 1, kind.flake, ({ at: [x, ground, z], drop, reach, cloud }, frame, index, matrix) => {
        const flake = sampleSnowfall(frame, index, drop);
        if (reach > sampleSummitCloud(flake.born, cloud, clouds.length).growth) return hidden(matrix);
        // It slants downwind as it falls.
        const slant = flake.fall * 0.15;
        billboard(matrix, x + flake.x + windX * slant, ground + drop - flake.fall, z + flake.z + windZ * slant, flake.size);
        return 1;
      }),
      each(life.gulls, gullsPerFlock, kind.gull, ([x, y, z], frame, index, matrix) => {
        const gull = sampleGull(frame, index);
        billboard(matrix, x + gull.x, y + gull.y, z + gull.z, 1.6, 0.8);
        return gull.wings;
      }),
      each([life.raptor], 1, kind.bird, ([x, y, z], frame, _index, matrix) => {
        const raptor = sampleRaptor(frame);
        billboard(matrix, x + raptor.x, y + raptor.y, z + raptor.z, 1.9, 0.95);
        return raptor.wings;
      }),
      each([flockFrom], flockBirds, kind.bird, (from, frame, index, matrix) => {
        const bird = sampleFlock(frame, index);
        if (!bird) return hidden(matrix);
        const { x, y, z } = from.clone().addScaledVector(flockPath, bird.t).addScaledVector(flockAhead, -bird.back)
          .addScaledVector(flockSide, bird.across);
        billboard(matrix, x, y + bird.y, z, 1.2, 0.6);
        return bird.wings;
      }),
      each(life.fish, 1, kind.fish, ([x, y, z], frame, index, matrix) => {
        const leap = sampleLeap(frame, index);
        if (leap.phase >= 1) return hidden(matrix);
        billboard(matrix, x + leap.x, y + leap.y, z + leap.z, 0.7);
        // The fish's tilt from rising to diving, encoded above zero so 0 still hides it.
        return 1 + leap.phase;
      }),
      each(life.fish, 1, kind.spray, ([x, y, z], frame, index, matrix) => {
        const leap = sampleLeap(frame, index);
        billboard(matrix, x + leap.x, y + 0.15, z + leap.z, 0.5 + 0.4 * (1 - leap.splash));
        return leap.splash;
      }),
      each(life.fireflies, firefliesPerSwarm, kind.firefly, ([x, y, z], frame, index, matrix) => {
        const firefly = sampleFirefly(frame, index);
        billboard(matrix, x + firefly.x, y + firefly.y, z + firefly.z, 0.14);
        return fireflies ? firefly.glow : hidden(matrix);
      }),
      each(life.butterflies, 1, kind.butterfly, ([x, y, z], frame, index, matrix) => {
        const flight = sampleButterfly(frame, index + 3);
        billboard(matrix, x + flight.x, y + flight.y, z + flight.z, 0.5, 0.38);
        return flight.wings;
      }),
      each(life.dragonflies, 1, kind.dragonfly, ([x, y, z], frame, index, matrix) => {
        const flight = sampleDragonfly(frame, index);
        billboard(matrix, x + flight.x, y + flight.y, z + flight.z, 0.9, 0.6);
        return 1 + flight.wings;
      }),
      each(life.leaves, leavesPerTree, kind.leaf, ([x, y, z], frame, index, matrix) => {
        const leaf = sampleLeaf(frame, index);
        billboard(matrix, x + leaf.x, y + leaf.y, z + leaf.z, leaf.size);
        return leaf.flip;
      }),
      each(life.surf, surfPuffs, kind.spray, ({ at: [x, y, z], radius }, frame, index, matrix) => {
        const surf = sampleSurf(frame, index % surfPuffs, Math.floor(index / surfPuffs), radius);
        if (!surf) return hidden(matrix);
        billboard(matrix, x + surf.x, y + surf.y, z + surf.z, surf.size);
        return surf.opacity;
      }),
    );
  }

  const steps = createFootsteps();
  if (footing) {
    cover([0, 30, 0], 200);
    emitters.push(
      // Prints lie on the sand, tilted to the slope.
      each([steps], footprints, kind.print, ({ prints }, frame, index, matrix) => {
        const mark = prints[index];
        const opacity = printOpacity(mark, frame / spriteFps);
        if (!mark || !opacity) return hidden(matrix);
        const { x, y, z } = mark.normal;
        normal.set(x, y, z);
        across.set(Math.cos(mark.yaw), 0, -Math.sin(mark.yaw)).addScaledVector(normal, -across.dot(normal)).normalize();
        along.crossVectors(across, normal);
        matrix.makeBasis(across, along, normal).scale(along.set(0.2, 0.32, 1))
          .setPosition(mark.x + x * 0.03, mark.y + y * 0.03, mark.z + z * 0.03);
        return opacity;
      }),
      each([steps], dustPuffs, kind.dust, ({ puffs }, frame, index, matrix) => {
        const mark = puffs[index];
        const puff = samplePuff(mark, frame / spriteFps);
        if (!mark || !puff) return hidden(matrix);
        billboard(matrix, puff.x, puff.y, puff.z, puff.size);
        return puff.opacity;
      }),
    );
  }

  if (rainDrops > 0) {
    cover([0, 30, 0], 200);
    emitters.push({
      kind: kind.rain, count: rainDrops, write: (frame, index, matrix) => {
        const drop = rain > 0 && sampleRain(frame, index, rain, player.x, player.y, player.z);
        if (!drop) return hidden(matrix);
        billboard(matrix, drop.x, drop.y, drop.z, rainWidth, rainLength);
        return 1;
      },
    });
  }

  const count = emitters.reduce((sum, { count: emitted }) => sum + emitted, 0);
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
  mesh.boundingSphere = bounds;
  mesh.renderOrder = 1;
  const matrix = new Matrix4();
  let time = 0;
  let frame = -1;
  let calm = false;

  return {
    mesh,
    update(delta: number, reduced: boolean, fade: number, night: boolean, raining: number) {
      time = advanceAmbience(time, delta, reduced);
      const nextFrame = ambientFrame(time);
      // Rain thickens in steps, so a change of weather rewrites the batch only now and then.
      const nextRain = Math.ceil(raining * 16) / 16;
      // Held rain still wraps around a player who walks on.
      const { position } = usePlayerStore.getState();
      const walked = rain > 0 && Math.hypot(position.x - player.x, position.z - player.z) > 2;
      if (nextFrame === frame && fade === roofFade && reduced === calm && night === fireflies && nextRain === rain && !walked) {
        return;
      }
      frame = nextFrame;
      rain = nextRain;
      Object.assign(player, position);
      roofFade = fade;
      fireflies = night;
      calm = reduced;
      // Footsteps are motion: with reduced motion there are none.
      if (reduced) clearFootsteps(steps);
      else if (footing) stepFootsteps(steps, frame / spriteFps, usePlayerStore.getState(), footing);
      let slot = 0;
      for (const emitter of emitters) {
        for (let index = 0; index < emitter.count; index++, slot++) {
          data.setXY(slot, emitter.kind, emitter.write(frame, index, matrix));
          mesh.setMatrixAt(slot, matrix);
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
 * Every ambient sprite on the island in one batch: chimney smoke, butterflies, waterfall spray, the campfire and its
 * sparks, the lighthouse beam, summit clouds and the snow falling from them, the island's small life, the dust and
 * prints of the player's footsteps, and rain.
 */
export function Ambience({
  atlas, clouds, fireflies = false, chimney, origin, falls = noFalls, campfire, lamp, life, cottageChimney, footing, reducedMotion, roofFade,
  weather, rainDrops = 0, snowLine = Infinity,
}: {
  atlas: Atlas;
  clouds?: TimeOfDayPreset["sky"]["clouds"];
  /** Whether the firefly swarms are out (night only). */
  fireflies?: boolean;
  chimney: Vector3;
  origin: Position;
  falls?: readonly RiverFall[];
  campfire?: Vector3;
  lamp?: Vector3;
  life?: AmbientPlaces;
  cottageChimney?: Vector3;
  footing?: Footing;
  reducedMotion: () => boolean;
  roofFade?: () => number;
  /** The island's weather, read each frame. */
  weather?: Weather;
  /** Raindrop sprites in a downpour, by quality tier. */
  rainDrops?: number;
  /** Above this height the peak keeps its snow, so it does not rain on the player. */
  snowLine?: number;
}) {
  const sprites = useMemo(
    () => createSprites(atlas, chimney, origin, falls, campfire, lamp, life, cottageChimney, footing, rainDrops),
    [atlas, chimney, origin, falls, campfire, lamp, life, cottageChimney, footing, rainDrops],
  );
  useLayoutEffect(() => sprites.dispose, [sprites]);
  useLayoutEffect(() => {
    const uniform = sprites.mesh.material.uniforms.spriteSwatches as { value: Vector2[] };
    summitCloudSwatches.forEach((entry, shade) => {
      uniform.value[entry] = atlasSampleUv(atlas, clouds?.[shade + 1] ?? swatches[entry]);
    });
  }, [atlas, clouds, sprites]);

  useSceneFrame((_, delta) => {
    // No rain falls through the cabin's roof onto the player inside.
    const sheltered = useWorldStore.getState().interior || usePlayerStore.getState().position.y > snowLine;
    sprites.update(delta, reducedMotion(), roofFade?.() ?? 0, fireflies, sheltered ? 0 : weather?.rain ?? 0);
  });

  return <primitive object={sprites.mesh} />;
}
