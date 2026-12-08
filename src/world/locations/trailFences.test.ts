import { describe, expect, it } from "vitest";
import { bakeHeightField } from "../terrain/heightField";
import { islandDef, type IslandPath } from "../terrain/islandDef";
import { pathSegments } from "../terrain/paths";
import { fenceFrame, fenceModels, fenceSetback, postSink, trailFences } from "./trailFences";

const field = bakeHeightField(islandDef);
const surface = (x: number, z: number) => field.surfaceHeightAt(x, z);
const fences = trailFences(islandDef, surface);
const trails = pathSegments(islandDef.paths, 0);

describe("trail fences", () => {
  it("fences the lift trail's switchback, one model per fenced trail named from the data", () => {
    expect(fences.map(({ name }) => name)).toEqual(fenceModels(islandDef));
    expect(fenceModels(islandDef)).toEqual(["fence_lift"]);
    expect(trailFences(islandDef, surface)).toEqual(fences);
    expect(fences[0].runs.flat().length).toBeGreaterThanOrEqual(4);
  });

  it("stands every post on the ground, outside the walkable width, above a drop", () => {
    const paths: readonly IslandPath[] = islandDef.paths;
    const { fenceDrop = Infinity } = paths.find(({ id }) => id === "lift")!;
    for (const run of fences.flatMap(({ runs }) => runs)) {
      for (const [index, [x, y, z]] of run.entries()) {
        expect(y).toBe(surface(x, z));
        expect(Math.min(...trails.map((trail) => trail.distanceAt(x, z)))).toBeGreaterThanOrEqual(fenceSetback - 0.05);
        // The ground falls away within a few metres of the post.
        const lowest = Math.min(...Array.from({ length: 16 }, (_, step) => {
          const angle = step * Math.PI / 8;
          return surface(x + Math.cos(angle) * 2.5, z + Math.sin(angle) * 2.5);
        }));
        expect(y - lowest).toBeGreaterThanOrEqual(fenceDrop - 0.05);
        if (index) expect(Math.hypot(x - run[index - 1][0], z - run[index - 1][2])).toBeLessThan(3);
      }
    }
  });

  it("frames the model at the lowest post's sunk foot", () => {
    const { origin, params } = fenceFrame(fences[0]);
    const posts = fences[0].runs.flat();
    expect(origin[1]).toBeCloseTo(Math.min(...posts.map(([, y]) => y)) - postSink, 9);
    expect(params.runs).toBe(fences[0].runs.length);
    for (const [run, points] of fences[0].runs.entries()) {
      for (const [index, [x, y, z]] of points.entries()) {
        expect(origin[0] + params[`x${run}_${index}`]).toBeCloseTo(x, 9);
        expect(params[`y${run}_${index}`]).toBeGreaterThanOrEqual(0);
        expect(origin[1] + postSink + params[`y${run}_${index}`]).toBeCloseTo(y, 9);
        expect(origin[2] + params[`z${run}_${index}`]).toBeCloseTo(z, 9);
      }
    }
  });

  it("refuses a fenced trail with no drop", () => {
    const paths = islandDef.paths.map((path) => path.id === "porch" ? { ...path, fenceDrop: 1 } : path);
    expect(() => trailFences({ ...islandDef, paths }, surface)).toThrow(/porch/);
  });
});
