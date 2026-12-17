import { describe, expect, it } from "vitest";
import { createColliderIndex, type Collider } from "../collision/colliders";
import { colliderPenetration } from "../collision/resolve";
import { bridgeDimensions } from "../locations/bridgeGround";
import { skiLiftLayout } from "../locations/skiLift";
import { stepProfile, trailFlights } from "../locations/trailSteps";
import { canStepTo, createPlayerState, playerRadius, stepPlayer, type PlayerWorld } from "../player/controller";
import { bakeHeightField } from "../terrain/heightField";
import { forestCrossing, islandDef } from "../terrain/islandDef";
import { createRivers } from "../terrain/river";
import { plantRiverBanks } from "../terrain/riverBanks";
import { buildScatter, groveAt, groves } from "../terrain/scatter";
import {
  ambientLife, ambientPlaces, bridge, cloudBase, cabin, campsite, easterEggs, faunaPopulations, headland, islandGround, islandRivers, islandSpawn,
  landmarks, landmarkSpawn, placeLandmarkPlants, scatterFootprints, seaTraffic,
} from "./world";
import { landmarkIds } from "../../state/worldStore";

const field = bakeHeightField(islandDef);
const sampleGround = islandGround(field);

describe("fauna habitats", () => {
  const zones = faunaPopulations.flatMap(({ zones }) => zones);

  it("keeps all 17 animals in separate ranges, with eight on Low", () => {
    expect(zones).toHaveLength(17);
    expect(faunaPopulations.reduce((sum, { lowCount = 1 }) => sum + lowCount, 0)).toBe(8);
    for (const [index, { center: [x, z], radius }] of zones.entries()) {
      for (const { center: [otherX, otherZ], radius: otherRadius } of zones.slice(index + 1)) {
        expect(Math.hypot(x - otherX, z - otherZ) - radius - otherRadius).toBeGreaterThan(8);
      }
    }
  });

  it("keeps resting points and refuges inside their zones", () => {
    for (const { center: [cx, cz], radius, stops, refuge } of zones) {
      for (const [x, z] of [...(stops ?? []), ...(refuge ? [refuge] : [])]) {
        expect(Math.hypot(x - cx, z - cz)).toBeLessThan(radius);
      }
    }
  });

  it("keeps both goat ranges clear of the lift corridor and stations", () => {
    const goats = faunaPopulations.find(({ poses }) => poses[0] === "mountain_goat")!;
    const lift = skiLiftLayout(field.surfaceHeightAt);
    for (const { center: [x, z], radius } of goats.zones) {
      expect(colliderPenetration({ x, z }, radius, lift.corridor)).toBeUndefined();
      for (const station of lift.stations) expect(Math.hypot(x - station.x, z - station.z) - radius).toBeGreaterThan(12);
    }
  });

  it("lets the crabs escape from dry sand into the surf", () => {
    const crabs = faunaPopulations.find(({ poses }) => poses[0] === "crab")!;
    for (const { stops, refuge } of crabs.zones) {
      if (!stops || !refuge) throw new Error("A crab range needs dry stops and a refuge in the surf.");
      for (const point of stops) expect(field.surfaceHeightAt(...point)).toBeGreaterThan(0);
      const depth = field.surfaceHeightAt(...refuge);
      expect(depth).toBeLessThan(0);
      expect(depth).toBeGreaterThan(-0.5);
    }
  });

  it("keeps every swimmer's route clear of the seabed", () => {
    for (const { stops, height } of zones) {
      if (height === undefined) continue;
      if (!stops) throw new Error("A swimmer needs stops.");
      for (const [index, [x, z]] of stops.entries()) {
        const [nx, nz] = stops[(index + 1) % stops.length];
        for (let t = 0; t <= 1; t += 0.125) {
          expect(field.surfaceHeightAt(x + (nx - x) * t, z + (nz - z) * t)).toBeLessThan(height - 1);
        }
      }
    }
  });

  it("keeps the turtle and the ray out of the surf break, whose waves would wash over them", () => {
    const { area } = islandDef.surf;
    const sea = faunaPopulations.filter(({ poses }) => poses[0] === "sea_turtle" || poses[0] === "ray");
    expect(sea).toHaveLength(2);
    for (const { center: [x, z], radius } of sea.flatMap(({ zones }) => zones)) {
      expect(x + radius < area.x[0] || x - radius > area.x[1] || z + radius < area.z[0] || z - radius > area.z[1]).toBe(true);
    }
  });

  it("keeps dolphin circuits offshore and above the seabed", () => {
    const dryGround = field.samples.reduce<[number, number][]>((points, height, index) => {
      if (height > 0) points.push([
        field.min + (index % field.size) * field.spacing,
        field.min + Math.floor(index / field.size) * field.spacing,
      ]);
      return points;
    }, []);
    const dolphins = faunaPopulations.find(({ poses }) => poses[0] === "dolphin")!;
    for (const { stops, height } of dolphins.zones) {
      if (!stops || height === undefined) throw new Error("A dolphin circuit needs stops and a swim height.");
      for (const [index, [x, z]] of stops.entries()) {
        const [nx, nz] = stops[(index + 1) % stops.length];
        for (let t = 0; t <= 1; t += 0.125) {
          const sampleX = x + (nx - x) * t;
          const sampleZ = z + (nz - z) * t;
          expect(field.surfaceHeightAt(sampleX, sampleZ)).toBeLessThan(height);
          const nearLand = dryGround.some(([landX, landZ]) => (landX - sampleX) ** 2 + (landZ - sampleZ) ** 2 < 22 ** 2);
          expect(nearLand, `dolphin circuit at ${sampleX}, ${sampleZ}`).toBe(false);
        }
      }
    }
  });
});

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

describe("sea traffic", () => {
  it("keeps every route in deep water, its stops inside the zone, and clear of the animals' ranges", () => {
    const animals = faunaPopulations.flatMap(({ zones }) => zones);
    for (const { zones } of seaTraffic) {
      for (const { center, radius, stops = [center] } of zones) {
        for (const [index, [x, z]] of stops.entries()) {
          expect(Math.hypot(x - center[0], z - center[1])).toBeLessThanOrEqual(radius);
          const [nextX, nextZ] = stops[(index + 1) % stops.length];
          for (let t = 0; t <= 1; t += 0.05) {
            const [px, pz] = [x + (nextX - x) * t, z + (nextZ - z) * t];
            expect(field.surfaceHeightAt(px, pz)).toBeLessThan(-4);
            for (const { center: [ax, az], radius: animalRadius } of animals) {
              expect(Math.hypot(px - ax, pz - az)).toBeGreaterThan(animalRadius + 8);
            }
          }
        }
      }
    }
  });

  it("follows a whale's surfacing: the spout at the top of the rise", () => {
    const whale = seaTraffic.find(({ poses }) => poses.includes("whale_spout"));
    expect(whale?.poses).toEqual(["whale", "whale_rise", "whale_spout", "whale_dive"]);
    expect(whale?.motion.arc?.phased).toBe(true);
  });
});

describe("easter eggs", () => {
  const plants = placeLandmarkPlants(field);
  const scatter = scatterFootprints([...plants, ...buildScatter(islandDef, field, scatterFootprints(plants, 1))], 1);
  const crabs = faunaPopulations.filter(({ poses }) => poses[0] === "crab").flatMap(({ zones }) => zones);
  const offPath = (x: number, z: number) => islandDef.paths.every(({ points, width }) => points.slice(1).every(([bx, bz], index) => {
    const [ax, az] = points[index];
    const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / ((bx - ax) ** 2 + (bz - az) ** 2)));
    return Math.hypot(x - ax - t * (bx - ax), z - az - t * (bz - az)) > width / 2 + 0.5;
  }));

  it("stands every egg on dry, walkable ground off the paths and clear of plants", () => {
    for (const { model, x, z } of easterEggs.props) {
      const ground = sampleGround(x, z);
      expect(ground, model).toBeDefined();
      expect(ground!.height - (ground!.water ?? 0), model).toBeGreaterThan(0.3);
      expect(islandRivers.surfaceAt(x, z), model).toBeUndefined();
      expect(offPath(x, z), model).toBe(true);
      expect(scatter.filter((collider) => colliderPenetration({ x, z }, 1, collider)), model).toEqual([]);
    }
  });

  it("keeps the beach eggs out of the crabs' ranges", () => {
    for (const { model, x, z } of easterEggs.props.filter(({ model }) => model !== "troll_sign")) {
      for (const { center: [cx, cz], radius } of crabs) expect(Math.hypot(x - cx, z - cz), model).toBeGreaterThan(radius + 1);
    }
  });

  it("puts the troll's sign on the east bank beside the bridge, facing walkers from the east", () => {
    const sign = easterEggs.props.find(({ model }) => model === "troll_sign")!;
    const [cx, cz] = forestCrossing.center;
    expect(Math.hypot(sign.x - cx, sign.z - cz)).toBeLessThan(8);
    expect(sign.x).toBeGreaterThan(cx);
    // The board's front is +Z turned by yaw.
    expect(Math.sin(sign.yaw)).toBeGreaterThan(0.7);
    const banks = plantRiverBanks(islandDef, field);
    expect(Math.min(...banks.map(({ x, z }) => Math.hypot(x - sign.x, z - sign.z)))).toBeGreaterThan(2);
  });
});

describe("overview pins", () => {
  it("starts the beach pin exactly where Explore always started", () => {
    expect(landmarkSpawn(field, "beach")).toEqual(islandSpawn(field));
  });

  it("starts every pin on dry, walkable ground clear of plants, facing its place", () => {
    const plants = placeLandmarkPlants(field);
    const scatter = scatterFootprints([...plants, ...buildScatter(islandDef, field, scatterFootprints(plants, 1))], 1);
    for (const id of landmarkIds) {
      const { position, facing } = landmarkSpawn(field, id);
      const ground = sampleGround(position.x, position.z);
      expect(canStepTo(ground, position.y), id).toBe(true);
      expect(ground?.water ?? -Infinity, id).toBeLessThan(position.y);
      expect(scatter.filter((collider) => colliderPenetration(position, playerRadius, collider)), id).toEqual([]);
      const [lookX, lookZ] = landmarks[id].look;
      expect(Math.sin(facing) * (lookX - position.x) + Math.cos(facing) * (lookZ - position.z), id).toBeGreaterThan(0);
    }
  });
});

describe("ambient life places", () => {
  const placements = [...placeLandmarkPlants(field), ...buildScatter(islandDef, field)].sort((a, b) => a.rank - b.rank);
  const life = ambientPlaces(field, placements);
  const rivers = createRivers(islandDef.rivers);
  const onRiver = (x: number, z: number) => {
    const river = rivers.sample(x, z);
    return river !== undefined && river.distance < river.width / 2;
  };

  it("is data: the same island gives the same places", () => {
    expect(ambientPlaces(field, placements)).toEqual(life);
  });

  it("hangs the summit's clouds around the upper horn and snows only from under them", () => {
    const { center: [peakX, peakZ], height, snowLine } = islandDef.peak;
    const [windX, windZ] = life.summit.wind;
    const topStation = skiLiftLayout(field.surfaceHeightAt).stations.find(({ kind }) => kind === "top")!;
    const { perCloud, spread } = ambientLife.summit.snow;
    expect(Math.hypot(windX, windZ)).toBeCloseTo(1);
    expect(life.summit.clouds).toHaveLength(ambientLife.summit.clouds.length);
    for (const { at: [x, y, z], width, flakes } of life.summit.clouds) {
      // At the top, over the snow, with the horn's tip above it.
      expect(y + width * 0.14).toBeLessThan(height - 2);
      expect(Math.hypot(x - peakX, z - peakZ)).toBeLessThan(20);
      // Clear of the lift's top station, where Explore looks up the slope.
      expect(Math.hypot(x - topStation.x, z - topStation.z)).toBeGreaterThan(14);
      const base = cloudBase(y, width);
      expect(flakes.length).toBeGreaterThan(perCloud / 2);
      for (const { at: [fx, ground, fz], drop, reach } of flakes) {
        expect(ground).toBe(field.surfaceHeightAt(fx, fz));
        expect(ground + drop).toBeCloseTo(base);
        expect(drop).toBeGreaterThan(2);
        // Under the cloud, and landing on the snow.
        expect(Math.hypot(fx - x, fz - z)).toBeLessThanOrEqual(reach * width * spread + 1e-9);
        expect(reach).toBeLessThanOrEqual(1);
        expect(ground).toBeGreaterThan(snowLine - 1);
      }
    }
  });

  it("puts the fish in the sea clear of the surf break and in the plunge pools, and the dragonflies over calm river water", () => {
    expect(life.fish).toHaveLength(ambientLife.fish.length + islandRivers.falls.length);
    const { area } = islandDef.surf;
    for (const [x, y, z] of life.fish.slice(0, ambientLife.fish.length)) {
      expect(y).toBe(0);
      expect(field.surfaceHeightAt(x, z)).toBeLessThan(-0.5);
      expect(x < area.x[0] - 10 || x > area.x[1] + 10 || z < area.z[0] - 10 || z > area.z[1] + 10).toBe(true);
    }
    const pools = life.fish.slice(ambientLife.fish.length);
    for (const [x, , z] of pools) expect(onRiver(x, z)).toBe(true);
    expect(life.dragonflies).toHaveLength(islandDef.rivers.length * ambientLife.dragonfliesPerRiver);
    for (const [x, y, z] of life.dragonflies) {
      expect(onRiver(x, z)).toBe(true);
      expect(y).toBeGreaterThan(1);
    }
  });

  it("flies gulls above the shore and the raptor and flock high over the island", () => {
    for (const [x, y, z] of life.gulls) expect(y - Math.max(field.surfaceHeightAt(x, z), 0)).toBeGreaterThan(8);
    expect(life.raptor[1]).toBeGreaterThan(islandDef.peak.snowLine);
    expect(Math.hypot(life.raptor[0] - islandDef.peak.center[0], life.raptor[2] - islandDef.peak.center[1])).toBe(0);
    // The flock starts and ends off the island, out over the sea.
    for (const [x, , z] of [life.flock.from, life.flock.to]) expect(field.surfaceHeightAt(x, z)).toBeLessThan(0);
  });

  it("takes butterflies and leaves from the scatter, and puts fireflies and surf where the data says", () => {
    expect(life.butterflies).toHaveLength(ambientLife.butterflies);
    for (const [x, y, z] of life.butterflies) {
      expect(placements.some((plant) => plant.model === "meadow_flowers" && plant.x === x && plant.z === z)).toBe(true);
      expect(y).toBeGreaterThan(field.surfaceHeightAt(x, z));
    }
    expect(life.leaves).toHaveLength(ambientLife.leaves);
    for (const [x, , z] of life.leaves) {
      expect(placements.some((plant) => plant.model.startsWith("tree_broadleaf") && plant.x === x && plant.z === z))
        .toBe(true);
      expect(groveAt(islandDef.seed, x, z)).toBeGreaterThanOrEqual(groves.grove);
    }
    expect(life.fireflies.map(([x, , z]) => [x, z])).toEqual(ambientLife.fireflies);
    for (const [x, y, z] of life.fireflies) expect(y).toBe(field.surfaceHeightAt(x, z));
    expect(life.surf.length).toBeGreaterThan(0);
    for (const { at: [x, y, z], radius } of life.surf) {
      expect(y).toBe(0);
      expect(radius).toBeGreaterThan(1);
      expect(Math.hypot(x, z)).toBeGreaterThan(100);
    }
  });
});
