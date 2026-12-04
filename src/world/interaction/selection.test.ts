import { describe, expect, it } from "vitest";
import type { PlayerState } from "../../state/playerStore";
import { rankNearby } from "./selection";

const player: PlayerState = {
  position: { x: 0, y: 0.5, z: 0 },
  velocity: { x: 0, z: 0 },
  facing: 0,
  state: "idle",
};
const item = (id: string, x: number, z: number, radius = 1.2) => ({
  id,
  position: { x, y: 2, z },
  radius,
});

describe("rankNearby", () => {
  it("uses ground distance and each anchor's radius", () => {
    const reachable = item("at the edge", 0.6, 0.8, 1);
    expect(rankNearby(player, [item("too far", 0.8, 0.8, 1), reachable])).toEqual([reachable]);
  });

  it("prioritises forward targets and sorts each direction by distance", () => {
    const behind = item("behind", 0, -0.2);
    const far = item("far", 0, 0.9);
    const near = item("near", 0.3, 0.2);
    expect(rankNearby(player, [behind, far, near])).toEqual([near, far, behind]);
    expect(rankNearby({ ...player, facing: Math.PI }, [behind, far, near])).toEqual([behind, near, far]);
  });
});
