import type { IslandDefinition } from "../terrain/islandDef";
import { pathRag, pathSegments } from "../terrain/paths";
import { createRivers } from "../terrain/river";
import { trailFlights } from "./trailSteps";

type Surface = (x: number, z: number) => number;
export type FencePost = readonly [x: number, y: number, z: number];
/**
 * A trail's rope fences as one model, `fence_<trail>`: each run's posts in world space, standing on the ground. The
 * name comes from the data alone, so the scene can load it before the terrain is baked.
 */
export type TrailFence = { name: string; runs: readonly (readonly FencePost[])[] };

export const fenceModels = (definition: Pick<IslandDefinition, "paths">) =>
  definition.paths.filter(({ fenceDrop }) => fenceDrop !== undefined).map(({ id }) => `fence_${id}`);

/** Posts stand this far outside the walkable edge, beyond the ragged rim. */
export const fenceSetback = pathRag.amplitude + 0.3;
/** How far beyond the fence line the drop is measured. */
const dropReach = 2.5;
const stationStep = 0.25;
const postSpacing = 2.4;
const shortestRun = 3;
/** Posts sink this far so their feet meet a sloping ground on every side. */
export const postSink = 0.15;

/**
 * The model's frame, shared by the generator's params and the runtime placement: the origin at the first post, at
 * the lowest post's sunk foot, and each post's ground relative to it.
 */
export function fenceFrame({ runs }: TrailFence) {
  const posts = runs.flat();
  const lowest = Math.min(...posts.map(([, y]) => y));
  const [originX, , originZ] = posts[0];
  return {
    origin: [originX, lowest - postSink, originZ] as const,
    params: {
      runs: runs.length,
      ...Object.fromEntries(runs.flatMap((run, runIndex) => [
        [`posts${runIndex}`, run.length],
        ...run.flatMap(([x, y, z], index) => [
          [`x${runIndex}_${index}`, x - originX], [`y${runIndex}_${index}`, y - lowest], [`z${runIndex}_${index}`, z - originZ],
        ]),
      ])),
    },
  };
}

/**
 * Rope fences along the drops beside each trail that sets `fenceDrop`: wherever the ground `dropReach` beyond the
 * fence line lies that far below it. Runs break at other trails, rivers and flights, and short runs are dropped.
 */
export function trailFences(definition: IslandDefinition, surface: Surface): TrailFence[] {
  const trails = pathSegments(definition.paths, 0);
  const rivers = createRivers(definition.rivers);
  const flights = trailFlights(definition.paths);
  const fences: TrailFence[] = [];

  function open(x: number, z: number) {
    if (trails.some((trail) => trail.distanceAt(x, z) < fenceSetback - 0.05)) return false;
    const river = rivers.sample(x, z);
    if (river && river.distance < river.width / 2 + river.river.bank + 1) return false;
    return flights.every(({ foot, up, across, reach, width }) => {
      const along = (x - foot[0]) * up[0] + (z - foot[1]) * up[1];
      const side = (x - foot[0]) * across[0] + (z - foot[1]) * across[1];
      return along < -1 || along > reach + 1 || Math.abs(side) > width / 2 + 1;
    });
  }

  for (const { id, points, width, fenceDrop } of definition.paths) {
    if (fenceDrop === undefined) continue;
    const offset = width / 2 + fenceSetback;
    const runs: FencePost[][] = [];
    for (const [index, [endX, endZ]] of points.slice(1).entries()) {
      const [startX, startZ] = points[index];
      const length = Math.hypot(endX - startX, endZ - startZ);
      const [dx, dz] = [(endX - startX) / length, (endZ - startZ) / length];
      for (const side of [-1, 1] as const) {
        const [nx, nz] = [-dz * side, dx * side];
        let run: number[] = [];
        const close = () => {
          if (run.length && run[run.length - 1] - run[0] >= shortestRun) {
            const [from, to] = [run[0], run[run.length - 1]];
            const spans = Math.max(1, Math.round((to - from) / postSpacing));
            const posts = Array.from({ length: spans + 1 }, (_, post): FencePost => {
              const along = from + (to - from) * post / spans;
              const x = startX + dx * along + nx * offset;
              const z = startZ + dz * along + nz * offset;
              return [x, surface(x, z), z];
            });
            runs.push(posts);
          }
          run = [];
        };
        for (let along = 0; along <= length; along += stationStep) {
          const x = startX + dx * along + nx * offset;
          const z = startZ + dz * along + nz * offset;
          const drop = surface(x, z) - surface(x + nx * dropReach, z + nz * dropReach);
          if (drop >= fenceDrop && open(x, z)) run.push(along);
          else close();
        }
        close();
      }
    }
    if (!runs.length) throw new Error(`The ${id} trail sets fenceDrop but no side drops that far.`);
    fences.push({ name: `fence_${id}`, runs });
  }
  return fences;
}
