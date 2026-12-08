import { createColliderIndex, type Collider } from "../collision/colliders";
import { colliderPenetration } from "../collision/resolve";
import { latticeValue, type HeightField } from "./heightField";
import type { IslandDefinition } from "./islandDef";
import { pathSegments } from "./paths";
import { createRivers } from "./river";
import type { ScatterModel, ScatterPlacement } from "./scatter";

const stationStep = 1.5;
/** The beach's sand, a little wider than the shader's, stays bare. */
const beach = { southness: 0.78, below: 4.5 } as const;
const steepest = 0.8;
const flowersBelow = 20;
/** Pebbles' solid radius per unit scale (`solidRadii.rock_round` in layout/world.ts). */
export const pebbleSolid = 0.71;

type Field = Pick<HeightField, "surfaceHeightAt" | "normalAt">;

/**
 * Plants each trail's sides from its own data: grass tufts leaning over the ragged edge, pebbles just off the
 * walkable width, and flower clumps a step further out. Rivers, the beach, snow, steep ground, other trails and
 * `colliders` stay clear. Pebbles keep rank 0 so their colliders are the same on every tier.
 */
export function plantPathEdges(
  definition: IslandDefinition, field: Field, colliders: readonly Collider[] = [],
): ScatterPlacement[] {
  const trails = pathSegments(definition.paths, 0);
  const rivers = createRivers(definition.rivers);
  const nearby = createColliderIndex(colliders);
  const placements: ScatterPlacement[] = [];

  function open(x: number, z: number, clearance: number) {
    const height = field.surfaceHeightAt(x, z);
    if (height >= definition.peak.snowLine - 1 || field.normalAt(x, z).y < steepest) return false;
    if (height < beach.below && z / Math.max(Math.hypot(x, z), 1) > beach.southness) return false;
    // Wide enough to leave the bridge's banks bare too.
    const river = rivers.sample(x, z);
    if (river && river.distance < river.width / 2 + river.river.bank + 1.5) return false;
    if (trails.some((trail) => trail.distanceAt(x, z) < clearance)) return false;
    return !(colliders.length && Array.from(nearby({ x, z }, clearance))
      .some((collider) => colliderPenetration({ x, z }, clearance, collider)));
  }

  function place(model: ScatterModel, x: number, z: number, scale: number, yaw: number, rank: number, sink: number) {
    placements.push({ model, x, y: field.surfaceHeightAt(x, z) - sink, z, scale, yaw, rank });
  }

  for (const [pathIndex, { points, width }] of definition.paths.entries()) {
    const seed = definition.seed ^ Math.imul(pathIndex + 1, 0x3c6ef372) ^ 0x7e1d;
    const half = width / 2;
    let station = 0;
    for (const [index, [endX, endZ]] of points.slice(1).entries()) {
      const [startX, startZ] = points[index];
      const length = Math.hypot(endX - startX, endZ - startZ);
      const [dx, dz] = [(endX - startX) / length, (endZ - startZ) / length];
      for (let along = stationStep / 2; along < length; along += stationStep, station++) {
        for (const side of [-1, 1] as const) {
          const roll = (lane: number) => latticeValue(seed ^ Math.imul(lane, 0x27d4eb2d), station, side) * 0.5 + 0.5;
          const at = (out: number, shift: number) => {
            const t = Math.min(Math.max(along + shift, 0), length);
            return [startX + dx * t - dz * out * side, startZ + dz * t + dx * out * side] as const;
          };
          const shift = (roll(1) - 0.5) * stationStep * 0.6;

          if (roll(2) < 0.38) {
            const [x, z] = at(half + 0.05 + roll(3) * 0.9, shift);
            // Blades may lean over the rag, but the base stays off the walkable width.
            if (open(x, z, 0.05)) place("grass_tuft", x, z, 0.7 + roll(4) * 0.45, roll(5) * Math.PI * 2, roll(6), 0.05);
          }
          if (roll(7) < 0.1) {
            const scale = 0.22 + roll(8) * 0.18;
            const solid = pebbleSolid * scale;
            const [x, z] = at(half + solid + 0.05 + roll(9) * 0.5, -shift);
            if (open(x, z, solid + 0.05)) place("rock_round", x, z, scale, roll(10) * Math.PI * 2, 0, 0.25 * scale);
          }
          if (roll(11) < 0.1) {
            const [x, z] = at(half + 0.45 + roll(12) * 1.1, shift * 0.5 + stationStep * 0.3);
            if (field.surfaceHeightAt(x, z) < flowersBelow && open(x, z, 0.4)) {
              place("meadow_flowers", x, z, 0.9 + roll(13) * 0.35, roll(14) * Math.PI * 2, roll(15), 0.03);
            }
          }
        }
      }
    }
  }

  return placements;
}
