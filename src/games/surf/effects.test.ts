import { describe, expect, it } from "vitest";
import type { SetCrest } from "../../world/water/surfBreak";
import { carveEdge, closeSurf, surfSplashes } from "./effects";
import type { Ride } from "./riding";
import { startSurfer, wipeoutDuration, type Surfer } from "./water";

const base: Surfer = { ...startSurfer({ x: 0, y: 0, z: 150 }, Math.PI), mode: "paddle", wet: true };
const ride: Ride = { waveStart: 1, side: 1, line: 0.6, lineSpeed: 0, speed: 6, across: 6, pocket: 0 };
const riding = (overrides: Partial<Ride>): Surfer => ({ ...base, mode: "ride", ride: { ...ride, ...overrides } });
const crest = (overrides: Partial<SetCrest>): SetCrest =>
  ({ z: 150, height: 1.5, broken: true, age: 1, steep: 1, pocket: 0, start: 1, face: 0, faceWidth: 2, ...overrides });

describe("rail spray", () => {
  it("bites only while turning at speed", () => {
    expect(carveEdge(base)).toBe(0);
    expect(carveEdge(riding({}))).toBe(0);
    expect(carveEdge(riding({ across: -2 }))).toBe(1);
    expect(carveEdge(riding({ across: -2, speed: 2 }))).toBe(0);
  });

  it("throws water outside the turn on each step, and over the lip off the top", () => {
    const carving = riding({ across: -2 });
    expect(surfSplashes(carving, carving, false, false)).toEqual([]);
    const [tail] = surfSplashes(carving, carving, true, false);
    expect(tail.drift[0]).toBeLessThan(0);
    expect(tail.drift[1]).toBeGreaterThan(0.5);
    expect(surfSplashes(riding({}), riding({}), true, false)).toEqual([]);
    const snap = riding({ line: 0.3, lineSpeed: 1 });
    expect(surfSplashes(snap, snap, true, false)).toHaveLength(1);
  });
});

describe("splashes", () => {
  it("splashes the nose once as a duck-dive starts", () => {
    const diving = { ...base, diveTime: 0 };
    expect(surfSplashes(base, diving, false, false)).toHaveLength(2);
    expect(surfSplashes(diving, { ...diving, diveTime: 0.1 }, true, false)).toEqual([]);
  });

  it("rolls whitewater over a tucked surfer toward the beach, and breaks a smaller burst on a hit", () => {
    const tucked = { ...base, diveTime: 0.5 };
    const under = surfSplashes(tucked, { ...tucked, bore: "under", lastBore: 3 }, false, false);
    expect(under).toHaveLength(4);
    for (const seed of under) expect(seed.drift[2]).toBeLessThan(0);
    expect(surfSplashes(base, { ...base, bore: "hit", lastBore: 3, wash: 0.7 }, false, false)).toHaveLength(3);
  });

  it("bursts all round as a wipeout starts, then churns on alternating sides until the surfer comes up", () => {
    const fallen = { ...base, mode: "wipeout" as const, wash: wipeoutDuration, bore: "hit" as const, lastBore: 3 };
    expect(surfSplashes(base, fallen, true, false)).toHaveLength(9);
    const [left] = surfSplashes(fallen, fallen, true, false);
    const [right] = surfSplashes(fallen, fallen, true, true);
    expect(Math.sign(left.drift[0])).toBe(-Math.sign(right.drift[0]));
    expect(surfSplashes(fallen, { ...fallen, wash: 0.2 }, true, false)).toEqual([]);
  });
});

describe("close surf", () => {
  it("rises as broken set waves near the surfer and peaks in a wipeout", () => {
    expect(closeSurf(base, [])).toBe(0);
    expect(closeSurf(base, [crest({ broken: false })])).toBe(0);
    expect(closeSurf(base, [crest({ z: 156 })])).toBeCloseTo(0.5);
    expect(closeSurf(base, [crest({ z: 170 })])).toBe(0);
    expect(closeSurf(base, [crest({ height: 0.75 })])).toBeCloseTo(0.5);
    expect(closeSurf({ ...base, mode: "wipeout" }, [])).toBe(1);
  });

  it("keeps the break loud on a ride, loudest in the pocket", () => {
    expect(closeSurf(riding({}), [])).toBe(0.5);
    expect(closeSurf(riding({ pocket: 1 }), [])).toBe(1);
  });
});
