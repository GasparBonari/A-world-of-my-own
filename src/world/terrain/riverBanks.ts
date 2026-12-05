import { latticeValue, type HeightField } from "./heightField";
import type { IslandDefinition } from "./islandDef";
import { pathSegments } from "./paths";
import { createRivers, riverStations, waterfallSlope, type Rivers } from "./river";
import type { ScatterModel, ScatterPlacement } from "./scatter";

const stationStep = 2.4;
const plungeBoulders = 7;
// Banks this close to sea level are beach; leave them bare.
const lowestPlanting = 0.8;

type Field = Pick<HeightField, "surfaceHeightAt">;

/**
 * Plants every river from its own data: reeds where the water meets each
 * bank, ferns along the crests, boulders in the shallows, and a ring of
 * boulders around each plunge pool. Boulders keep rank 0 so their colliders
 * are the same on every tier.
 */
export function plantRiverBanks(definition: IslandDefinition, field: Field): ScatterPlacement[] {
  const trails = pathSegments(definition.paths, 0);
  const rivers = createRivers(definition.rivers);
  const placements: ScatterPlacement[] = [];
  const clearOfTrails = (x: number, z: number, radius: number) =>
    trails.every((trail) => trail.distanceAt(x, z) >= radius);

  function place(model: ScatterModel, x: number, z: number, scale: number, yaw: number, rank: number, sink = 0.05) {
    placements.push({ model, x, y: field.surfaceHeightAt(x, z) - sink, z, scale, yaw, rank });
  }

  for (const [riverIndex, river] of definition.rivers.entries()) {
    const seed = definition.seed ^ Math.imul(riverIndex + 1, 0x632be5ab);
    const stations = riverStations(river, stationStep);

    for (const [index, station] of stations.entries()) {
      if (station.fall > waterfallSlope || station.surface < lowestPlanting) continue;
      for (const side of [-1, 1] as const) {
        const roll = (lane: number) => latticeValue(seed ^ Math.imul(lane, 0x27d4eb2d), index, side) * 0.5 + 0.5;
        const sideways = (distance: number, along = 0) => [
          station.x - station.flow[1] * distance * side + station.flow[0] * along,
          station.z + station.flow[0] * distance * side + station.flow[1] * along,
        ] as const;
        const shift = (roll(1) - 0.5) * stationStep * 0.8;

        if (roll(2) < 0.55) {
          const shore = waterline(field, rivers, sideways(0, shift), station.flow, side);
          if (shore && clearOfTrails(...shore, 0.9)) {
            place("reed_clump", ...shore, 0.8 + roll(3) * 0.4, roll(4) * Math.PI * 2, roll(5));
          }
        }
        if (roll(6) < 0.42) {
          const [x, z] = sideways(station.width / 2 + river.bank + 0.6 + roll(7) * 1.6, -shift);
          const fern = roll(8) < 0.6 ? "grass_tuft" : "bush";
          if (clearOfTrails(x, z, 1.2)) place(fern, x, z, 0.9 + roll(9) * 0.5, roll(10) * Math.PI * 2, roll(11));
        }
        if (roll(12) < 0.13) {
          const [x, z] = sideways(station.width / 2 * (0.45 + roll(13) * 0.4), shift * 0.5);
          const scale = 0.45 + roll(14) * 0.3;
          if (clearOfTrails(x, z, 1.4)) place("rock_round", x, z, scale, roll(15) * Math.PI * 2, 0, 0.2 * scale);
        }
      }
    }

    // Flank each plunge pool a few metres below the fall, leaving the fall and its outflow open.
    const feet = stations.flatMap((candidate, index) =>
      stations[index - 1]?.fall > waterfallSlope && candidate.fall <= waterfallSlope ? [index] : []);
    for (const footIndex of feet) {
      const station = stations[Math.min(footIndex + 1, stations.length - 1)];
      const heading = Math.atan2(station.flow[0], station.flow[1]);
      for (let index = 0; index < plungeBoulders; index++) {
        const roll = (lane: number) => latticeValue(seed ^ Math.imul(lane, 0x165667b1), index, 7) * 0.5 + 0.5;
        const side = index % 2 ? 1 : -1;
        const angle = heading + side * Math.PI * (0.22 + 0.36 * roll(1));
        const radius = station.width / 2 + 0.4 + roll(2) * 1.2;
        const x = station.x + Math.sin(angle) * radius;
        const z = station.z + Math.cos(angle) * radius;
        const scale = 0.6 + roll(3) * 0.5;
        const base = 0.63 * scale;
        const ground = Math.min(...[[0, 0], [base, 0], [-base, 0], [0, base], [0, -base]]
          .map(([dx, dz]) => field.surfaceHeightAt(x + dx, z + dz)));
        // Boulders high on the gorge wall would hang on the cliff.
        if (ground > station.surface + 0.8) continue;
        placements.push({
          model: roll(4) < 0.5 ? "rock" : "rock_round", x, y: ground - 0.25 * scale, z, scale,
          yaw: roll(5) * Math.PI * 2, rank: 0,
        });
      }
    }
  }

  return placements;
}

/**
 * The first point outward from `start` where the bank stands clear of the
 * local river surface, nudged ashore. Undefined when the bank stays wet.
 */
function waterline(
  field: Field, rivers: Rivers, [startX, startZ]: readonly [number, number], flow: readonly [number, number], side: -1 | 1,
) {
  for (let distance = 0; distance < 8; distance += 0.2) {
    const x = startX - flow[1] * (distance + 0.15) * side;
    const z = startZ + flow[0] * (distance + 0.15) * side;
    const nearest = rivers.sample(x, z);
    if (!nearest || nearest.distance > nearest.width / 2 + nearest.river.bank) return undefined;
    if (field.surfaceHeightAt(x, z) >= nearest.surface - 0.04) return [x, z] as const;
  }
  return undefined;
}
