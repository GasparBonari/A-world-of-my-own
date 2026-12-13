import { describe, expect, it } from "vitest";
import {
  backAtRack, modeDepths, startSurfer, stepSurfer, stillDepth, strokePeriod, strokePull, wadeSpeed,
  type Surfer, type SurfInput, type SurfWater,
} from "./water";

/** A beach rising toward −Z: dry above z = 110, 1 m deep at z ≈ 116.7. */
function beach(flow = 0, lift = 0): SurfWater {
  return {
    ground: (_, z) => 1.65 - (z - 100) * 0.15,
    sea: () => ({ lift, flow }),
    walk: (from, movement, allows) => {
      const to = { x: from.x + movement.x, z: from.z + movement.z };
      return allows(to) ? to : from;
    },
    bounds: { x: [-50, 50], z: [90, 200] },
  };
}

const forward: SurfInput = { paddle: true, steer: 0 };
const still: SurfInput = { paddle: false, steer: 0 };

function run(surfer: Surfer, input: SurfInput, water: SurfWater, seconds: number) {
  let next = surfer;
  for (let t = 0; t < seconds; t += 1 / 60) next = stepSurfer(next, input, water, 1 / 60);
  return next;
}

const afloat = (water: SurfWater, overrides: Partial<Surfer> = {}): Surfer =>
  ({ ...startSurfer({ x: 0, y: 0, z: 130 }, 0), mode: "paddle", wet: true, ...overrides, y: water.sea(0, 130).lift });

describe("surfer on foot", () => {
  it("walks the board across the sand at carrying pace, feet on the ground", () => {
    const water = beach();
    const walked = run(startSurfer({ x: 0, y: water.ground(0, 101), z: 101 }, 0), forward, water, 2);
    expect(walked.mode).toBe("carry");
    expect(walked.speed).toBeCloseTo(2.4, 1);
    expect(walked.z).toBeGreaterThan(104);
    expect(walked.y).toBeCloseTo(water.ground(walked.x, walked.z));
    expect(walked.wet).toBe(false);
  });

  it("wades slower as the water deepens, then lies down to paddle once it's deep enough", () => {
    const water = beach();
    let surfer = startSurfer({ x: 0, y: water.ground(0, 108), z: 108 }, 0);
    const modes = new Set<string>();
    let slowest = Infinity;
    for (let t = 0; t < 12 && surfer.mode !== "paddle"; t += 1 / 60) {
      surfer = stepSurfer(surfer, forward, water, 1 / 60);
      modes.add(surfer.mode);
      if (surfer.mode === "wade") slowest = Math.min(slowest, surfer.speed);
    }
    expect([...modes]).toEqual(["carry", "wade", "paddle"]);
    expect(stillDepth(water, surfer.x, surfer.z)).toBeGreaterThan(modeDepths.paddle[1]);
    expect(slowest).toBeLessThan(wadeSpeed(0.3));
    expect(surfer.wet).toBe(true);
    expect(surfer.y).toBe(0);
  });

  it("keeps to the beach: it won't climb inland or leave the bounds", () => {
    const water = beach();
    const inland = run(startSurfer({ x: 0, y: water.ground(0, 101), z: 101 }, Math.PI), forward, water, 4);
    expect(water.ground(inland.x, inland.z)).toBeLessThanOrEqual(2);
    expect(inland.speed).toBeLessThan(0.1);
  });

  it("turns right toward −X, as seen from behind", () => {
    const water = beach();
    const turned = run(startSurfer({ x: 0, y: 1.5, z: 101 }, 0), { paddle: true, steer: 1 }, water, 0.3);
    expect(turned.heading).toBeLessThan(0);
    expect(turned.x).toBeLessThan(0);
  });
});

describe("paddling", () => {
  it("strokes each arm in turn, pulling for the first part of each stroke", () => {
    expect(strokePull(0)).toBeGreaterThan(0);
    expect(strokePull(strokePeriod * 0.8)).toBe(0);
    expect(strokePull(strokePeriod * 1.1)).toBeGreaterThan(0);
  });

  it("builds up to a steady paddling speed", () => {
    const water = beach();
    const cruising = run(afloat(water), forward, water, 10);
    expect(cruising.mode).toBe("paddle");
    expect(cruising.speed).toBeGreaterThan(1.2);
    expect(cruising.speed).toBeLessThan(1.6);
  });

  it("glides to a stop after the last stroke", () => {
    const water = beach();
    const cruising = run(afloat(water), forward, water, 10);
    const coasting = run(cruising, still, water, 1);
    expect(coasting.speed).toBeLessThan(cruising.speed);
    expect(coasting.speed).toBeGreaterThan(0.3);
    const stopped = run(cruising, still, water, 12);
    expect(stopped.speed).toBeLessThan(0.1);
    const glide = stopped.z - cruising.z;
    expect(glide).toBeGreaterThan(1);
    expect(glide).toBeLessThan(5);
  });

  it("pivots quicker from rest than at speed", () => {
    const water = beach();
    const fromRest = run(afloat(water), { paddle: false, steer: -1 }, water, 0.5);
    const cruising = run(afloat(water), forward, water, 10);
    const atSpeed = run(cruising, { paddle: true, steer: -1 }, water, 0.5);
    expect(fromRest.heading).toBeGreaterThan(atSpeed.heading - cruising.heading);
    expect(fromRest.speed).toBe(0);
  });

  it("drifts with the water's flow", () => {
    const water = beach(-2);
    const drifted = run(afloat(water, { z: 170 }), still, water, 2);
    expect(170 - drifted.z).toBeCloseTo(3, 1);
    expect(drifted.x).toBe(0);
  });

  it("rides the surface up and down", () => {
    const water = beach(0, 0.6);
    expect(run(afloat(water), still, water, 0.1).y).toBeCloseTo(0.6);
  });

  it("stands up into a wade when paddling into the shallows, and not before", () => {
    const water = beach();
    // 0.7 m of still water sits between the two mode depths: each mode holds there.
    const between = 100 + (1.65 + 0.7) / 0.15;
    expect(run(afloat(water, { z: between }), still, water, 0.5).mode).toBe("paddle");
    expect(run({ ...startSurfer({ x: 0, y: -0.7, z: between }, 0), mode: "wade", wet: true }, still, water, 0.5).mode)
      .toBe("wade");

    const shoreward = run(afloat(water, { z: between }), forward, water, 1);
    let landing = { ...shoreward, heading: Math.PI };
    while (landing.mode === "paddle") landing = stepSurfer(landing, forward, water, 1 / 60);
    expect(landing.mode).toBe("wade");
    expect(stillDepth(water, landing.x, landing.z)).toBeLessThan(modeDepths.paddle[0]);
    expect(landing.speed).toBeLessThanOrEqual(wadeSpeed(stillDepth(water, landing.x, landing.z)) + 1e-9);
  });

  it("stays inside the surf area", () => {
    const water = beach();
    const out = run(afloat(water, { z: 198 }), forward, water, 10);
    expect(out.z).toBeLessThanOrEqual(200);
  });
});

describe("walking back", () => {
  it("ends at the boards only after a swim", () => {
    const rack = { x: 0, z: 101 };
    const dry = startSurfer({ x: 0, y: 1.5, z: 101 }, 0);
    expect(backAtRack(dry, rack)).toBe(false);
    expect(backAtRack({ ...dry, wet: true }, rack)).toBe(true);
    expect(backAtRack({ ...dry, wet: true, z: 104 }, rack)).toBe(false);
    expect(backAtRack({ ...dry, wet: true, mode: "wade" }, rack)).toBe(false);
  });
});
