import { describe, expect, it } from "vitest";
import { initialScore, scoreRun } from "../core/scoring";
import { generateCourse, sampleCourse, type CourseFeature, type SnowboardCourse } from "./course";
import { startRide, type RidingState } from "./riding";
import { gateLane, scoreRide, startProgress } from "./scoring";

const generated = generateCourse(2026);
const course = { ...generated, features: [] };
const idle = { steer: 0, pressed: false, held: false };

function state(track: SnowboardCourse, distance: number, x: number, extra: Partial<RidingState> = {}): RidingState {
  const center = sampleCourse(track, distance);
  const offset = x - center.x;
  return { ...startRide(track), distance, offset, y: sampleCourse(track, distance, offset).y, ...extra };
}

function landing(steer: number, seconds: number) {
  const takeoff = { ...startRide(course), airborne: true };
  const inAir = { ...takeoff, elapsedSeconds: seconds * 0.75 };
  const holding = scoreRide(course, startProgress(), takeoff, inAir, { steer, pressed: true, held: true });
  const landed = scoreRide(course, holding.progress, inAir, { ...inAir, airborne: false, elapsedSeconds: seconds }, idle);
  return { holding, landed };
}

describe("snowboard scoring", () => {
  it("awards grabs only on landing, with more points for longer grabs", () => {
    expect(landing(0, 0.1).landed.events).toEqual([]);
    const short = landing(0, 0.4);
    const long = landing(0, 0.8);
    expect(short.holding.events).toEqual([]);
    expect(short.holding.progress.air?.trick).toMatchObject({ kind: "grab" });
    expect(short.landed.events).toEqual([{ type: "trick", points: 65 }]);
    expect(long.landed.events).toEqual([{ type: "trick", points: 95 }]);
    expect(long.landed.progress.air).toBeNull();
    const grounded = startRide(course);
    const tried = scoreRide(course, startProgress(), grounded, { ...grounded, elapsedSeconds: 0.2 }, { ...idle, pressed: true });
    expect(tried.progress.air).toBeNull();
    expect(tried.events).toEqual([]);
  });

  it("allows a quick tap and stops counting the grab when the rider releases it", () => {
    const takeoff = { ...startRide(course), airborne: true };
    const start = { ...takeoff, elapsedSeconds: 0.08 };
    const tap = scoreRide(course, startProgress(), takeoff, start, { ...idle, pressed: true });
    expect(tap.progress.air?.trick).toMatchObject({ kind: "grab", released: false });
    const released = { ...start, elapsedSeconds: 0.24 };
    const rest = scoreRide(course, tap.progress, start, released, idle);
    expect(rest.progress.air?.trick).toMatchObject({ kind: "grab", released: true });
    const landed = scoreRide(course, rest.progress, released, { ...released, elapsedSeconds: 0.7, airborne: false }, idle);
    expect(landed.events).toEqual([{ type: "trick", points: 50 }]);
  });

  it("scores a complete spin in either direction and drops an unfinished one", () => {
    for (const steer of [-1, 1]) {
      expect(landing(steer, 0.36).landed.events).toEqual([]);
      const { holding, landed } = landing(steer, 0.5);
      expect(holding.events).toEqual([]);
      expect(holding.progress.air?.trick).toMatchObject({ kind: "spin", direction: steer, turns: 0.9375 });
      expect(landed.events).toEqual([{ type: "trick", points: 160 }]);
    }
    expect(landing(1, 0.8).landed.events).toEqual([{ type: "trick", points: 184 }]);
  });

  it("builds a combo across clean trick landings and clears it on a crash without banking the air trick", () => {
    const first = landing(0, 0.4).landed.events.reduce(scoreRun, initialScore);
    const second = landing(1, 0.5).landed.events.reduce(scoreRun, first);
    expect(second).toEqual({ points: 385, combo: 2 });
    const takeoff = { ...startRide(course), airborne: true };
    const inAir = { ...takeoff, elapsedSeconds: 0.5 };
    const grab = scoreRide(course, startProgress(), takeoff, inAir, { ...idle, pressed: true, held: true });
    const fallen = { ...inAir, airborne: false, recovery: 1, elapsedSeconds: 0.6 };
    const crashed = scoreRide(course, grab.progress, inAir, fallen, { ...idle, held: true });
    expect(crashed.progress.air).toBeNull();
    expect(crashed.events.reduce(scoreRun, second)).toEqual({ points: 385, combo: 0 });
    const recovering = scoreRide(course, crashed.progress, fallen, { ...fallen, recovery: 0.5 }, { ...idle, pressed: true });
    expect(recovering.events).toEqual([]);
  });

  it("awards a gate once when the rider sweeps across the painted lane on its inside", () => {
    const distance = 20;
    const gate: CourseFeature = { ...sampleCourse(course, distance, 4), distance, kind: "gate",
      variant: "slalom_gate_red", radius: 1 };
    const track = { ...course, features: [gate] };
    const [left, right] = gateLane(track, gate);
    const before = state(track, 19.5, left - 0.2);
    const after = state(track, 20.5, right + 0.2, { elapsedSeconds: 0.1 });
    const crossed = scoreRide(track, startProgress(), before, after, idle);
    expect(crossed.events).toEqual([{ type: "points", points: 40 }]);
    expect(scoreRide(track, crossed.progress, after, state(track, 21, right), idle).events).toEqual([]);

    for (const miss of [gate.x, gate.x + 1.5, left - 1]) {
      expect(scoreRide(track, startProgress(), state(track, 19.5, miss), state(track, 20.5, miss), idle).events)
        .toEqual([]);
    }
  });

  it("collects each reachable pickup once and restores them on a new run", () => {
    const distance = 20;
    const pickup: CourseFeature = { ...sampleCourse(course, distance, -3), distance, kind: "pickup",
      variant: "pickup", radius: 0.4 };
    const track = { ...course, features: [pickup] };
    const before = state(track, 18.5, pickup.x);
    const after = state(track, 20, pickup.x, { elapsedSeconds: 0.15 });
    const collected = scoreRide(track, startProgress(), before, after, idle);
    expect(collected.events).toEqual([{ type: "points", points: 25 }]);
    expect(collected.progress.collected.has(pickup)).toBe(true);
    expect(scoreRide(track, collected.progress, after, state(track, 20.4, pickup.x), idle).events).toEqual([]);
    expect(scoreRide(track, startProgress(), before, after, idle).events).toEqual([{ type: "points", points: 25 }]);

    const high = { ...before, airborne: true, y: pickup.y + 2.5 };
    const over = { ...after, airborne: true, y: pickup.y + 2.5 };
    expect(scoreRide(track, startProgress(), high, over, idle).events).toEqual([]);
  });
});
