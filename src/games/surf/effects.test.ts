import { describe, expect, it } from "vitest";
import type { SetCrest } from "../../world/water/surfBreak";
import { carveEdge, closeSurf, surfSplashes } from "./effects";
import type { Ride } from "./riding";
import { startSurfer, wipeoutDuration, type Surfer } from "./water";

const base: Surfer = { ...startSurfer({ x: 0, y: 0, z: 150 }, Math.PI), mode: "paddle", wet: true };
const ride: Ride = { waveStart: 1, side: 1, line: 0.6, lineSpeed: 0, speed: 6, across: 6, pocket: 0, rebound: 0, foam: 0 };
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
  it("streams a wake off both rails while the take-off window is open, kicking up as it opens", () => {
    const lifted: Surfer = { ...base, cue: "pop" };
    const opening = surfSplashes({ ...base, cue: "paddle" }, lifted, false, false);
    expect(opening).toHaveLength(2);
    const planing = surfSplashes(lifted, lifted, true, false);
    expect(planing).toHaveLength(2);
    expect(opening[0].drift[1]).toBeGreaterThan(planing[0].drift[1]);
    // Facing −Z: the puffs start behind the board, at +Z, ride shoreward with the face and spread to both sides.
    for (const puff of planing) {
      expect(puff.z).toBeGreaterThan(base.z);
      expect(puff.drift[2]).toBeLessThan(-0.8);
    }
    expect(Math.sign(planing[0].drift[0])).toBe(-Math.sign(planing[1].drift[0]));
    expect(surfSplashes(lifted, lifted, false, false)).toEqual([]);
    expect(surfSplashes({ ...base, cue: "paddle" }, { ...base, cue: "paddle" }, true, false)).toEqual([]);
  });

  it("bursts whitewater behind the board once as it rebounds off the foam", () => {
    const rebounding = riding({ rebound: 0.6 });
    const burst = surfSplashes(riding({}), rebounding, false, false);
    expect(burst).toHaveLength(3);
    // Riding right after the bounce, the burst flies back left, toward the section.
    for (const puff of burst) expect(puff.drift[0]).toBeLessThan(0);
    expect(surfSplashes(rebounding, riding({ rebound: 0.5 }), false, false)).toEqual([]);
  });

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
