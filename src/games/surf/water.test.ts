import { describe, expect, it } from "vitest";
import {
  backAtRack, carryRunSpeed, diveDuration, diveWindow, modeDepths, startSurfer, stepSurfer, stillDepth, strokePeriod, strokePull, wadeSpeed, wipeoutDuration,
  type Surfer, type SurfInput, type SurfWater,
} from "./water";

/** A beach rising toward −Z: dry above z = 110, 1 m deep at z ≈ 116.7. */
function beach(flow = 0, lift = 0): SurfWater {
  return {
    ground: (_, z) => 1.65 - (z - 100) * 0.15,
    sea: () => ({ lift, flow, bore: 0, boreStart: null }),
    setCrests: () => [],
    waveSpeed: () => 2.5,
    waveRate: () => 1,
    peakX: 0,
    walk: (from, movement, allows) => {
      const to = { x: from.x + movement.x, z: from.z + movement.z };
      return allows(to) ? to : from;
    },
    bounds: { x: [-50, 50], z: [90, 200] },
    lineup: { center: [30, 165], radius: 5 },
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

  it("runs with the board on the sand, but wading slows a runner like a walker", () => {
    const water = beach();
    const ran = run(startSurfer({ x: 0, y: water.ground(0, 100.5), z: 100.5 }, 0), { ...forward, run: true }, water, 1.5);
    expect(ran.mode).toBe("carry");
    expect(ran.speed).toBeCloseTo(carryRunSpeed, 1);
    const wading = (input: SurfInput) => run(startSurfer({ x: 0, y: water.ground(0, 113.5), z: 113.5 }, 0), input, water, 0.5);
    const waded = wading({ ...forward, run: true });
    expect(waded.mode).toBe("wade");
    expect(waded.speed).toBeCloseTo(wading(forward).speed);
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
    expect(cruising.speed).toBeGreaterThan(1.55);
    expect(cruising.speed).toBeLessThan(2);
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

describe("paddling through the break", () => {
  const diving = { ...forward, dive: true };

  function meetWhitewater(age: number, strength = 1.1, held = true) {
    const water = beach();
    const started = run(afloat(water, { speed: 1.7 }), diving, water, age);
    water.sea = () => ({ lift: 0.4, flow: -1.6, bore: strength, boreStart: 0 });
    return { started, water, hit: stepSurfer(started, { ...forward, dive: held }, water, 1 / 60) };
  }

  it("keeps most of the speed when the surfer is tucked and still holding the dive", () => {
    const { started, water, hit } = meetWhitewater(diveWindow[0] + 0.15);
    expect(hit.bore).toBe("under");
    expect(hit.speed).toBeGreaterThan(started.speed * 0.85);
    expect(run(hit, diving, water, 0.3).z).toBeGreaterThan(hit.z);
  });

  it.each([[0.05, true], [diveWindow[1] + 0.15, true], [diveWindow[0] + 0.15, false]])(
    "washes the surfer back with dive age %s and the control held %s",
    (age, held) => {
      const { started, water, hit } = meetWhitewater(age, 1.1, held);
      expect(hit.bore).toBe("hit");
      expect(hit.speed).toBeLessThan(started.speed * 0.4);
      expect(run(hit, diving, water, 0.35).z).toBeLessThan(hit.z - 0.5);
    },
  );

  it("surfaces after an early dive and waits for a new press", () => {
    const water = beach();
    const expired = run(afloat(water), diving, water, diveDuration + 0.2);
    expect(expired.diveTime).toBeNull();
    expect(run(expired, diving, water, 0.4).diveTime).toBeNull();
    const released = stepSurfer(expired, forward, water, 1 / 60);
    expect(stepSurfer(released, diving, water, 1 / 60).diveTime).toBe(0);
  });

  it("knocks a late paddler off on a strong front and allows them to recover through the same bore", () => {
    const { water, hit } = meetWhitewater(0, 1.8);
    expect(hit.mode).toBe("wipeout");
    expect(hit.speed).toBe(0);
    const recovered = run(hit, diving, water, wipeoutDuration + 0.25);
    expect(recovered.mode).toBe("paddle");
    expect(recovered.wash).toBe(0);
    expect(recovered.z).toBeLessThan(hit.z - 1);
  });

  it("takes one hit if the wash pushes the surfer out of the front and that wave catches up again", () => {
    const { water, hit } = meetWhitewater(0, 1.8);
    const sameWave = water.sea;
    water.sea = beach().sea;
    const pushedAhead = run(hit, forward, water, 0.6);
    expect(pushedAhead.bore).toBe("clear");
    water.sea = sameWave;
    const caughtAgain = stepSurfer(pushedAhead, forward, water, 1 / 60);
    expect(caughtAgain.wash).toBeLessThan(pushedAhead.wash);
    const recovered = run(caughtAgain, forward, water, 1);
    water.sea = () => ({ ...sameWave(0, 0), boreStart: 8 });
    expect(stepSurfer(recovered, forward, water, 1 / 60).mode).toBe("wipeout");
  });

  it("puts the surfer on their feet if the wash reaches the shallows", () => {
    const water = beach(-2);
    const knockedOff = afloat(water, { z: 115.1, mode: "wipeout", wash: 1 });
    const landed = run(knockedOff, still, water, 0.2);
    expect(landed.mode).toBe("wade");
    expect(landed.y).toBeCloseTo(water.ground(landed.x, landed.z));
  });

  it("slows to a sit at the lineup and leaves it on the next paddle press", () => {
    const water = { ...beach(), lineup: { center: [0, 136] as const, radius: 3 } };
    const stopped = run(afloat(water, { speed: 1.7 }), forward, water, 5);
    expect(stopped.mode).toBe("sit");
    expect(stopped.speed).toBeLessThan(0.05);
    const released = stepSurfer({ ...stopped, z: 132.9 }, still, water, 1 / 60);
    expect(run(released, forward, water, 1).mode).toBe("paddle");
  });
});
