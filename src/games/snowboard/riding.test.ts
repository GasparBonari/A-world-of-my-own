import { describe, expect, it } from "vitest";
import { generateCourse, sampleCourse, snowboardTargetSpeed, type CourseFeature, type SnowboardCourse } from "./course";
import { kickerSizes } from "./kickerProfile";
import { ridingSurface, startRide, stepRide, type RidingInput, type RidingState } from "./riding";

const coast: RidingInput = { steer: 0, brake: false, jump: false, trickHeld: false };
const course = generateCourse(2026);

function withFeature(variant: CourseFeature["variant"], kind: CourseFeature["kind"], radius: number) {
  const shape = { ...course, centerXs: course.centerXs.map(() => 0) };
  const feature: CourseFeature = { ...sampleCourse(shape, 20), variant, kind, distance: 20, radius };
  return { ...shape, features: [feature] };
}

function atDistance(track: SnowboardCourse, distance: number): RidingState {
  return { ...startRide(track), distance, speed: snowboardTargetSpeed, y: sampleCourse(track, distance).y };
}

function ride(track: SnowboardCourse, run: RidingState, seconds: number, inputs: Partial<RidingInput> = {}, fps = 60) {
  const input = { ...coast, ...inputs };
  for (let frame = 0; frame < Math.round(seconds * fps); frame++) {
    run = stepRide(track, run, input, 1 / fps);
  }
  return run;
}

describe("snowboard riding", () => {
  it("can coast down the winding line from spawn to the finish on generated courses", () => {
    for (const seed of [0, 1, 2026, -1]) {
      const track = generateCourse(seed);
      const run = ride(track, startRide(track), 90, {}, 30);
      expect(run).toMatchObject({ distance: track.length, offset: 0, recovery: 0 });
      expect(run.elapsedSeconds).toBeGreaterThan(45);
      expect(run.elapsedSeconds).toBeLessThan(90);
      expect(stepRide(track, run, coast, 0.1)).toBe(run);
    }
  });

  it("carves faster than coasting, brakes to a crawl, and stays inside the banks", () => {
    const track = { ...course, features: [] };
    const start = startRide(track);
    const left = ride(track, start, 3, { steer: -1 });
    const right = ride(track, start, 3, { steer: 1 });
    expect(left.offset).toBeLessThan(0);
    expect(right.offset).toBeCloseTo(-left.offset);
    expect(right.distance).toBeGreaterThan(ride(track, start, 3).distance);
    const braking = ride(track, right, 2, { brake: true });
    expect(braking.speed).toBeCloseTo(3.2);
    expect(braking.distance).toBeGreaterThan(right.distance);
    expect(ride(track, right, 6, { steer: 1 }).offset).toBeLessThan(track.halfWidth);
  });

  it("jumps once per press and lands back on the snow", () => {
    const run = atDistance(course, 2);
    const jump = stepRide(course, run, { ...coast, jump: true }, 1 / 30);
    expect(jump.airborne).toBe(true);
    expect(jump.y).toBeGreaterThan(run.y);
    const landed = ride(course, jump, 1.5);
    expect(landed.airborne).toBe(false);
    expect(landed.y).toBe(ridingSurface(course, landed.distance, landed.offset).y);
  });

  it("crashes only on touchdown if Trick is still held", () => {
    const track = { ...course, features: [] };
    const ground = atDistance(track, 2);
    const held = { ...coast, trickHeld: true };
    const jump = stepRide(track, ground, { ...held, jump: true }, 1 / 30);
    expect(jump).toMatchObject({ airborne: true, recovery: 0 });
    expect(stepRide(track, ground, held, 0.15).recovery).toBe(0);

    const descent = { ...jump, y: ground.y + 0.05, verticalSpeed: -3 };
    const fallen = stepRide(track, descent, held, 0.15);
    expect(fallen).toMatchObject({ airborne: false, speed: 0, verticalSpeed: 0 });
    expect(fallen.recovery).toBeGreaterThan(1);
    expect(fallen.y).toBe(ridingSurface(track, fallen.distance, fallen.offset).y);
    expect(ride(track, fallen, 1.5, held)).toMatchObject({ airborne: false, recovery: 0 });
    expect(stepRide(track, descent, coast, 0.15)).toMatchObject({ airborne: false, recovery: 0 });
  });

  it.each(["kicker", "kicker_big"] as const)("rides up %s, launches off the deck and lands beyond the ramp", (variant) => {
    const track = withFeature(variant, "kicker", 4.5);
    const ramp = kickerSizes[variant];
    const run = atDistance(track, 20 - ramp.length / 2 - 0.3);
    const deck = ride(track, run, (ramp.length * 0.68 + 0.3) / snowboardTargetSpeed, {}, 120);
    expect(deck.airborne).toBe(false);
    expect(deck.y - sampleCourse(track, deck.distance).y).toBeCloseTo(ramp.height, 1);
    const launch = ride(track, deck, 0.09, {}, 120);
    expect(launch.airborne).toBe(true);
    const landed = ride(track, launch, 1.5);
    expect(landed.distance).toBeGreaterThan(20 + ramp.length / 2);
    expect(landed.airborne).toBe(false);
    expect(landed.y).toBe(sampleCourse(track, landed.distance).y);
    expect(ridingSurface(track, 20, 4).y).toBe(sampleCourse(track, 20, 4).y);
  });

  it.each(["pine", "rock"] as const)("loses time hitting a %s and recovers on the clear line", (kind) => {
    const track = withFeature(kind === "pine" ? "tree_pine" : "rock", kind, 1.5);
    const shape = generateCourse(1);
    const offset = 5;
    const obstacle = { ...track.features[0], ...sampleCourse(shape, 20, offset) };
    const crashCourse = { ...shape, features: [obstacle] };
    const run = { ...atDistance(crashCourse, 17), offset, y: sampleCourse(crashCourse, 17, offset).y };
    const crash = stepRide(crashCourse, ride(crashCourse, run, 0.08), coast, 0.15);
    expect(crash.recovery).toBeGreaterThan(0);
    expect(crash.speed).toBe(0);
    const recovering = ride(crashCourse, crash, 0.7);
    expect(recovering.distance).toBe(crash.distance);
    expect(recovering.elapsedSeconds - crash.elapsedSeconds).toBeCloseTo(0.7);
    const recovered = ride(crashCourse, crash, 2.5);
    expect(recovered).toMatchObject({ offset: 0, recovery: 0 });
    expect(recovered.distance).toBeGreaterThan(20);
    expect(recovered.distance).toBeLessThan(ride({ ...shape, features: [] }, run, 2.73).distance);
  });

  it("ignores invalid frame lengths and bounds catch-up after a stall", () => {
    const run = atDistance(course, 2);
    expect(stepRide(course, run, coast, -1)).toBe(run);
    expect(stepRide(course, run, coast, Number.NaN)).toBe(run);
    expect(stepRide(course, run, coast, 5)).toEqual(stepRide(course, run, coast, 0.15));
  });
});
