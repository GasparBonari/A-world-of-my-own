import { describe, expect, it } from "vitest";
import { createAnimal, sampleAnimalPose, stepAnimal, type FaunaZone } from "./behaviour";

const zone: FaunaZone = { center: [4, -2], radius: 5 };
const motion = { speed: 1, flee: { radius: 3, speed: 3 } };
const farAway = { x: 40, y: 0, z: 40 };

describe("fauna behaviour", () => {
  it("spawns deterministically, idles, then wanders and rests at its target", () => {
    const start = createAnimal(zone, 31);
    expect(createAnimal(zone, 31)).toEqual(start);
    expect(createAnimal(zone, 32).home).not.toEqual(start.home);

    let animal = start;
    for (let frame = 0; frame < start.wait; frame++) animal = stepAnimal(animal, zone, motion, 0, farAway);
    expect(animal.position).toEqual(start.home);
    animal = stepAnimal(animal, zone, motion, 0, farAway);
    expect(animal.mode).toBe("wander");
    expect(animal.position).not.toEqual(start.home);
    const target = animal.target;
    for (let frame = 0; frame < 110 && animal.mode === "wander"; frame++) {
      animal = stepAnimal(animal, zone, motion, 0, farAway);
    }
    expect(animal).toMatchObject({ mode: "idle", position: target, gait: 0 });
  });

  it("flees from a nearby player, then returns home once the player leaves", () => {
    const start = createAnimal(zone, 31);
    const player = { ...start.position, x: start.position.x + 0.3, y: 0 };
    let animal = stepAnimal(start, zone, motion, 0, player);
    expect(animal.mode).toBe("flee");
    expect(animal.position.x).toBeLessThan(start.position.x);
    expect(animal.gait).toBe(1);

    animal = stepAnimal(animal, zone, motion, 0, farAway);
    expect(animal.mode).toBe("return");
    for (let frame = 0; frame < 10 && animal.mode === "return"; frame++) {
      animal = stepAnimal(animal, zone, motion, 0, farAway);
    }
    expect(animal).toMatchObject({ mode: "idle", position: start.home, gait: 0 });
  });

  it("keeps wandering and fleeing inside the zone, including when started on the boundary", () => {
    let animal = { ...createAnimal(zone, 31), position: { x: 9, z: -2 } };
    animal = stepAnimal(animal, zone, motion, 0, { x: 8, y: 0, z: -2 });
    expect(animal).toMatchObject({ mode: "flee", position: { x: 9, z: -2 }, gait: 0 });
    for (let frame = 0; frame < 1000; frame++) {
      const player = frame % 200 < 20 ? { ...animal.position, y: 0 } : farAway;
      animal = stepAnimal(animal, zone, motion, 0, player);
      expect(Math.hypot(animal.position.x - 4, animal.position.z + 2)).toBeLessThan(5 + 1e-10);
    }
  });

  it("waits outside the alert radius while the player is still at its home", () => {
    const player = { x: 4, y: 0, z: -2 };
    const animal = { ...createAnimal(zone, 31), home: player, position: { x: 7.1, z: -2 },
      mode: "flee" as const, gait: 3 };
    expect(stepAnimal(animal, zone, motion, 0, player)).toMatchObject({
      mode: "flee", position: animal.position, gait: 0,
    });
  });

  it("walks between authored ledges and lands on the next ledge", () => {
    const ledges: FaunaZone = { center: [4, -2], radius: 5, stops: [[3, -2], [6, -2]] };
    const start = createAnimal(ledges, 30);
    let animal = { ...start, wait: 0 };
    for (let frame = 0; frame < 60; frame++) {
      animal = stepAnimal(animal, ledges, motion, 0, farAway);
      if (animal.mode === "idle") break;
    }
    expect(animal).toMatchObject({ mode: "idle", position: { x: 6, z: -2 }, gait: 0 });
  });

  it("runs all the way to cover and evades a player in the way", () => {
    const home = { x: 4, z: -2 };
    const sheltered: FaunaZone = { ...zone, stops: [[home.x, home.z]], refuge: [8, -2] };
    const start = createAnimal(sheltered, 31);
    const player = { x: 3, y: 0, z: -2 };
    let animal = start;
    for (let frame = 0; frame < 20; frame++) animal = stepAnimal(animal, sheltered, motion, 0, player);
    expect(animal).toMatchObject({ mode: "flee", position: { x: 8, z: -2 }, gait: 0 });
    expect(stepAnimal(animal, sheltered, motion, 0, farAway).mode).toBe("return");
    const blocked = stepAnimal(start, sheltered, motion, 0, { x: 5, y: 0, z: -2 });
    expect(blocked.position.x).toBeLessThan(home.x);
  });

  it("ignores players on another level and lets a species opt out of fleeing", () => {
    const animal = createAnimal(zone, 31);
    expect(stepAnimal(animal, zone, motion, 0, { ...animal.position, y: 4 }).mode).toBe("idle");
    expect(stepAnimal(animal, zone, { speed: 1 }, 0, { ...animal.position, y: 0 }).mode).toBe("idle");
  });

  it("cycles separate pose geometries with the lift and pitch of a hop", () => {
    const arc = { frames: 5, height: 0.6, pitch: 0.4 };
    expect(Array.from({ length: 6 }, (_, gait) => sampleAnimalPose(gait, 3, arc).frame)).toEqual([0, 1, 2, 1, 2, 1]);
    expect(sampleAnimalPose(0, 3, arc)).toEqual({ frame: 0, lift: 0, pitch: 0 });
    expect(sampleAnimalPose(1, 3, arc)).toMatchObject({ lift: 0, pitch: -0.4 });
    expect(sampleAnimalPose(3, 3, arc).lift).toBeCloseTo(0.6);
    expect(sampleAnimalPose(5, 3, arc).pitch).toBeCloseTo(0.4);
  });

  it("shows phased poses in turn over each arc, peaking on the middle one", () => {
    const arc = { frames: 6, height: 3, phased: true };
    expect(Array.from({ length: 13 }, (_, gait) => sampleAnimalPose(gait, 4, arc).frame))
      .toEqual([0, 1, 1, 2, 2, 3, 3, 1, 1, 2, 2, 3, 3]);
    const lifts = Array.from({ length: 6 }, (_, step) => sampleAnimalPose(step + 1, 4, arc).lift);
    expect(Math.max(...lifts)).toBe(Math.max(lifts[2], lifts[3]));
  });
});
