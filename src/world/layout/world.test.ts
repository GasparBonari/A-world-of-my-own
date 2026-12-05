import { describe, expect, it } from "vitest";
import { createColliderIndex } from "../collision/colliders";
import { createPlayerState, stepPlayer, type PlayerWorld } from "../player/controller";
import { bakeHeightField } from "../terrain/heightField";
import { islandDef } from "../terrain/islandDef";
import { buildScatter } from "../terrain/scatter";
import { cabin, islandGround, islandSpawn, placeLandmarkPlants, scatterFootprints } from "./world";

const field = bakeHeightField(islandDef);
const sampleGround = islandGround(field);

describe("walkable island layout", () => {
  it("starts on the beach trail and samples the actual cabin stair heights", () => {
    const { position: { x, y, z } } = islandSpawn(field);
    expect([x, z]).toEqual(islandDef.beach.arrival);
    expect(y).toBeGreaterThan(0);
    expect(y).toBe(field.surfaceHeightAt(x, z));

    const [cabinX, cabinY, cabinZ] = cabin.position;
    const heights = [7, 6.6, 6.1, 5.7].map((localZ) => sampleGround(cabinX + 1.65, cabinZ + localZ)?.height);
    expect(heights).toEqual([cabinY, cabinY + 1 / 6, cabinY + 2 / 6, cabinY + 0.5]);
  });

  it("uses only the solid scatter footprints present on the active tier", () => {
    const plants = placeLandmarkPlants(field);
    expect(scatterFootprints(plants, 0.4)).toContainEqual({ shape: "circle", x: 4.9, z: 104.2, radius: 0.309 });
    expect(scatterFootprints(plants, 0.4).map(({ x, z }) => [x, z])).not.toContainEqual([15.6, 55.3]);
    const procedural = buildScatter(islandDef, field);
    expect(scatterFootprints(procedural, 0.4).length).toBeLessThan(scatterFootprints(procedural, 0.7).length);
  });

  it("crosses the island from the south beach to the north cliff rim in roughly 30 seconds", () => {
    const plants = placeLandmarkPlants(field);
    const placements = [...plants, ...buildScatter(islandDef, field, scatterFootprints(plants, 1))];
    const world: PlayerWorld = {
      sampleGround,
      nearby: createColliderIndex(scatterFootprints(placements, 0.7)),
    };
    let player = createPlayerState(islandSpawn(field));
    let frames = 0;
    // Pass east of the cabin deck and the plateau rock.
    for (const [x, z] of [[7, 96], [14, 81], [31.5, 60], [34, -102]]) {
      while (frames < 2200 && Math.hypot(x - player.position.x, z - player.position.z) > 0.5) {
        const dx = x - player.position.x;
        const dz = z - player.position.z;
        const length = Math.hypot(dx, dz);
        player = stepPlayer(player, { move: { x: dx / length, z: dz / length }, run: true }, world, 1 / 60);
        frames++;
      }
      expect(Math.hypot(x - player.position.x, z - player.position.z)).toBeLessThan(0.5);
    }
    expect(field.surfaceHeightAt(34, -108)).toBeLessThan(0);
    expect(frames / 60).toBeGreaterThan(28);
    expect(frames / 60).toBeLessThan(34);
  });

  it("fords the river on the forest trail and is held back by the channel beside it", () => {
    const world = { sampleGround, nearby: createColliderIndex([]) };
    function walk(from: readonly [number, number], to: readonly [number, number]) {
      let player = createPlayerState(islandSpawn(field, false, from));
      for (let frame = 0; frame < 12 * 60; frame++) {
        const dx = to[0] - player.position.x;
        const dz = to[1] - player.position.z;
        const length = Math.hypot(dx, dz);
        if (length < 0.5) break;
        player = stepPlayer(player, { move: { x: dx / length, z: dz / length }, run: false }, world, 1 / 60);
      }
      return player.position;
    }
    // East bank to west bank along the trail, both ways.
    expect(walk([-12, 57.7], [-32, 54]).x).toBeLessThan(-31);
    expect(walk([-32, 54], [-12, 57.7]).x).toBeGreaterThan(-13);
    // Upstream of the ford the deep channel stops a player walking across it.
    expect(walk([-16, 45.5], [-32, 45.5]).x).toBeGreaterThan(-24);
  });

  it("stops a player running straight out from the beach at the water limit", () => {
    const world = { sampleGround, nearby: createColliderIndex([]) };
    let player = createPlayerState(islandSpawn(field));
    for (let frame = 0; frame < 5 * 60; frame++) {
      player = stepPlayer(player, { move: { x: 0, z: 1 }, run: true }, world, 1 / 60);
    }
    expect(player.position.y).toBeGreaterThanOrEqual(-0.4);
    expect(player.position.y).toBeLessThan(-0.32);
    expect(player.state).toBe("idle");
  });
});
