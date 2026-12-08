import { describe, expect, it } from "vitest";
import { createColliderIndex, type Collider } from "../collision/colliders";
import { bridgeDimensions } from "../locations/bridgeGround";
import { stepProfile, trailFlights } from "../locations/trailSteps";
import { createPlayerState, playerRadius, stepPlayer, type PlayerWorld } from "../player/controller";
import { bakeHeightField } from "../terrain/heightField";
import { forestCrossing, islandDef } from "../terrain/islandDef";
import { plantRiverBanks } from "../terrain/riverBanks";
import { buildScatter } from "../terrain/scatter";
import {
  bridge, cabin, campsite, headland, islandGround, islandSpawn, placeLandmarkPlants, scatterFootprints,
} from "./world";

const field = bakeHeightField(islandDef);
const sampleGround = islandGround(field);

describe("campsite layout", () => {
  const flat = islandDef.flattenZones.find(({ id }) => id === "campsite")!;
  const clearing = islandDef.paths.find(({ id }) => id === "campfire")!;

  it("stands every prop on the level campsite flat", () => {
    for (const { model, x, z } of campsite.props) {
      const [cx, cz] = flat.center;
      expect(Math.hypot((x - cx) / flat.radii[0], (z - cz) / flat.radii[1]), model).toBeLessThan(0.85);
      expect(field.surfaceHeightAt(x, z), model).toBeCloseTo(flat.height, 1);
    }
  });

  it("lights the fire inside the trodden clearing at the end of the forest trail", () => {
    const fire = campsite.props.find(({ model }) => model === "campfire")!;
    const [[ax, az], [bx, bz]] = clearing.points;
    const t = ((fire.x - ax) * (bx - ax) + (fire.z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2);
    expect(t).toBeGreaterThan(0);
    expect(t).toBeLessThan(1);
    expect(Math.hypot(fire.x - ax - t * (bx - ax), fire.z - az - t * (bz - az))).toBeLessThan(clearing.width / 4);
    const trail = islandDef.paths.find(({ id }) => id === "forest")!;
    const [endX, endZ] = trail.points.at(-1)!;
    expect(Math.hypot(fire.x - endX, fire.z - endZ)).toBeLessThan(clearing.width);
  });
});

describe("headland layout", () => {
  const knoll = islandDef.flattenZones.find(({ id }) => id === "lighthouse")!;

  it("stands the lighthouse, cottage and fence on the level knoll top", () => {
    for (const { model, x, z } of headland.props) {
      expect(field.surfaceHeightAt(x, z), `${model} at ${x}, ${z}`).toBeCloseTo(knoll.height, 1);
    }
    expect(headland.props.filter(({ model }) => model === "rail_fence").length).toBeGreaterThan(5);
  });

  it("turns the lighthouse door to the end of its path", () => {
    const lighthouse = headland.props.find(({ model }) => model === "lighthouse")!;
    const [endX, endZ] = islandDef.paths.find(({ id }) => id === "lighthouse")!.points.at(-1)!;
    const door = [lighthouse.x + Math.sin(lighthouse.yaw) * 2.3, lighthouse.z + Math.cos(lighthouse.yaw) * 2.3];
    expect(Math.hypot(door[0] - endX, door[1] - endZ)).toBeLessThan(1);
  });

  it("walks and runs up each flight to its top and back down to the trail", () => {
    for (const flight of trailFlights(islandDef.paths)) {
      const { length, base, treads } = stepProfile(flight, (x, z) => field.surfaceHeightAt(x, z));
      const [footX, footZ] = flight.foot;
      const { up } = flight;
      const below = [footX - up[0] * 1.5, footZ - up[1] * 1.5] as const;
      const above = [footX + up[0] * (length + 1.5), footZ + up[1] * (length + 1.5)] as const;
      for (const run of [false, true]) {
        const climb = walk([below, above], run);
        expect(Math.hypot(climb.position.x - above[0], climb.position.z - above[1])).toBeLessThan(0.5);
        expect(climb.position.y).toBeCloseTo(base + treads.at(-1)!.height, 1);
        expect(climb.steepest).toBeLessThanOrEqual(0.2);
        const descent = walk([above, below], run);
        expect(Math.hypot(descent.position.x - below[0], descent.position.z - below[1])).toBeLessThan(0.5);
      }
    }
  });

  it("climbs the lift trail's switchback and steps at walking speed, between the handrails", () => {
    const { points } = islandDef.paths.find(({ id }) => id === "lift")!;
    // The handrail colliders `trail_steps` gives each flight.
    const rails = trailFlights(islandDef.paths).flatMap((flight): Collider[] => {
      const { length } = stepProfile(flight, (x, z) => field.surfaceHeightAt(x, z));
      return [-1, 1].map((side) => ({
        shape: "box", halfX: 0.1, halfZ: length / 2, yaw: flight.yaw,
        x: flight.foot[0] + flight.up[0] * length / 2 + flight.across[0] * side * (flight.width / 2 + 0.05),
        z: flight.foot[1] + flight.up[1] * length / 2 + flight.across[1] * side * (flight.width / 2 + 0.05),
      }));
    });
    const length = points.slice(1).reduce((sum, [x, z], index) =>
      sum + Math.hypot(x - points[index][0], z - points[index][1]), 0);
    for (const run of [false, true]) {
      const climb = walk(points, run, rails);
      const [endX, endZ] = points.at(-1)!;
      expect(Math.hypot(climb.position.x - endX, climb.position.z - endZ)).toBeLessThan(0.5);
      // Nothing blocks or slows the climb beyond turning at the bends.
      expect(climb.seconds).toBeLessThan(length / (run ? 6.5 : 3.5) * 1.1 + 1);
    }
  });
});

/** Steers the player through each point in turn at 60 fps. */
function walk(points: readonly (readonly [number, number])[], run: boolean, colliders: readonly Collider[] = []) {
  const world = { sampleGround, nearby: createColliderIndex(colliders) };
  let player = createPlayerState(islandSpawn(field, false, points[0]));
  let steepest = 0;
  let frame = 0;
  for (const [toX, toZ] of points.slice(1)) {
    for (; frame < 60 * 60; frame++) {
      const dx = toX - player.position.x;
      const dz = toZ - player.position.z;
      const distance = Math.hypot(dx, dz);
      if (distance < 0.3) break;
      const before = player.position.y;
      player = stepPlayer(player, { move: { x: dx / distance, z: dz / distance }, run }, world, 1 / 60);
      steepest = Math.max(steepest, player.position.y - before);
    }
  }
  return { position: player.position, steepest, seconds: frame / 60 };
}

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

  it("walks and runs over the bridge both ways, with rails and deep water blocking side access", () => {
    const [centerX, , centerZ] = bridge.position;
    const { railOffset, railWidth } = bridgeDimensions;
    const rails = [-1, 1].map((side) => ({
      shape: "box" as const, x: centerX, z: centerZ + side * railOffset,
      halfX: forestCrossing.halfSpan, halfZ: railWidth / 2, yaw: 0,
    }));
    const banks = plantRiverBanks(islandDef, field);
    const scatter = scatterFootprints([...banks, ...buildScatter(islandDef, field, rails)], 1);
    const world = { sampleGround, nearby: createColliderIndex([...rails, ...scatter]) };
    function move(from: readonly [number, number], to: readonly [number, number], run: boolean) {
      let player = createPlayerState(islandSpawn(field, false, from));
      let highest = player.position.y;
      for (let frame = 0; frame < 12 * 60; frame++) {
        const dx = to[0] - player.position.x;
        const dz = to[1] - player.position.z;
        const length = Math.hypot(dx, dz);
        if (length < 0.5) break;
        player = stepPlayer(player, { move: { x: dx / length, z: dz / length }, run }, world, 1 / 60);
        highest = Math.max(highest, player.position.y);
      }
      return { position: player.position, highest };
    }
    for (const run of [false, true]) {
      const westbound = move([-16, centerZ], [-29.5, centerZ], run);
      const eastbound = move([-29.5, centerZ], [-16, centerZ], run);
      expect(westbound.position.x).toBeLessThan(-29);
      expect(eastbound.position.x).toBeGreaterThan(-16.5);
      expect(westbound.highest).toBeCloseTo(10.45);
      expect(eastbound.highest).toBeCloseTo(10.45);
    }

    for (const side of [-1, 1]) {
      const { position } = move([centerX, centerZ], [centerX, centerZ + side * 4], true);
      expect(Math.abs(position.z - centerZ)).toBeCloseTo(railOffset - railWidth / 2 - playerRadius);
    }
    expect(move([-16, 50], [-32, 50], false).position.x).toBeGreaterThan(-24);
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
