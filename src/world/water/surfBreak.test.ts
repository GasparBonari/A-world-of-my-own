import { describe, expect, it } from "vitest";
import { bakeHeightField } from "../terrain/heightField";
import { islandDef } from "../terrain/islandDef";
import {
  barHeight, barLine, crestAt, createSurfBreak, emptySurfPoint, surfaceAt, surfRoar, surfWaves, waveLife, type Wave,
} from "./surfBreak";

const def = islandDef.surf;
const field = bakeHeightField(islandDef);
const surf = createSurfBreak(def, field.surfaceHeightAt);
const [peakX, peakZ] = def.peak;
const deep = 20;
const setWave: Wave = { start: 0, height: 2, set: true };
/** Seconds until a crest reaches `z`. */
const arrival = (z: number) => (def.spawn - z) / def.speed;

function allWaves(until: number) {
  const byStart = new Map<number, Wave>();
  for (let time = 0; time < until; time += 1) for (const wave of surfWaves(def, time)) byStart.set(wave.start, wave);
  return [...byStart.values()].sort((a, b) => a.start - b.start).filter((wave) => wave.start >= waveLife(def));
}

describe("set timing", () => {
  const waves = allWaves(4000);
  const sets: Wave[][] = [];
  let lastSet: Wave | undefined;
  for (const wave of waves.filter((each) => each.set)) {
    if (!lastSet || wave.start - lastSet.start > def.sets.spacing[1] + 1e-9) sets.push([]);
    sets[sets.length - 1].push(wave);
    lastSet = wave;
  }

  it("brings 3–5 waves every 40–60 s", () => {
    expect(sets.length).toBeGreaterThan(60);
    for (const set of sets.slice(0, -1)) expect(set.length).toBeGreaterThanOrEqual(def.sets.waves[0]);
    for (const set of sets) expect(set.length).toBeLessThanOrEqual(def.sets.waves[1]);
    for (let index = 1; index < sets.length - 1; index++) {
      const gap = sets[index][0].start - sets[index - 1][0].start;
      expect(gap).toBeGreaterThanOrEqual(def.sets.every[0] - 1e-9);
      expect(gap).toBeLessThanOrEqual(def.sets.every[1] + 1e-9);
    }
  });

  it("keeps set waves in range and lull waves too small for the bar", () => {
    for (const wave of waves) {
      if (wave.set) {
        expect(wave.height).toBeGreaterThanOrEqual(def.sets.height[0]);
        expect(wave.height).toBeLessThanOrEqual(def.sets.height[1]);
      } else {
        expect(wave.height).toBeLessThan(def.bar.breaks);
      }
    }
  });

  it("never stacks two crests closer than the lull spacing", () => {
    for (let index = 1; index < waves.length; index++) {
      expect(waves[index].start - waves[index - 1].start).toBeGreaterThanOrEqual(def.lull.spacing[0] - 1e-9);
    }
  });

  it("lists only crests on the patch", () => {
    for (const time of [0, 33.3, 500, 1234.5]) {
      for (const wave of surfWaves(def, time)) {
        const z = def.spawn - def.speed * (time - wave.start);
        expect(z).toBeLessThanOrEqual(def.spawn);
        expect(z).toBeGreaterThanOrEqual(def.area.z[0] - 1e-9);
      }
    }
  });
});

describe("breaking", () => {
  it("breaks at the peak first, then peels along the bar at each side's speed", () => {
    const before = crestAt(def, setWave, arrival(peakZ) - 0.05, peakX, deep);
    const after = crestAt(def, setWave, arrival(peakZ) + 0.05, peakX, deep);
    expect(before.broken).toBe(false);
    expect(after.broken).toBe(true);

    for (const [side, sign] of [[def.peel.right, 1], [def.peel.left, -1]] as const) {
      const x = peakX + sign * 12;
      const breaks = arrival(barLine(def, x));
      expect(breaks - arrival(peakZ)).toBeCloseTo(12 / side.speed, 6);
      expect(crestAt(def, setWave, breaks - 0.05, x, deep).broken).toBe(false);
      expect(crestAt(def, setWave, breaks + 0.05, x, deep).broken).toBe(true);
    }
  });

  it("steepens unbroken faces as they near the bar, steepest beside the breaking section", () => {
    const face = (time: number, x: number) => {
      const crest = crestAt(def, setWave, time, x, deep);
      let steepest = 0;
      for (let u = -5; u <= 0; u += 0.05) steepest = Math.max(steepest, surfaceAt(def, crest, u, deep, emptySurfPoint()).face);
      return { crest, steepest };
    };
    const far = face(arrival(peakZ + 20), peakX);
    const near = face(arrival(peakZ + 1), peakX);
    expect(far.crest.steep).toBe(0);
    expect(near.crest.steep).toBeGreaterThan(0.9);
    expect(near.steepest).toBeGreaterThan(far.steepest + 0.3);

    // Two seconds after the peak breaks, the right-hand section has run 10 m.
    const time = arrival(peakZ) + 2;
    const pocket = crestAt(def, setWave, time, peakX + 2 * def.peel.right.speed + 1, deep);
    expect(pocket.broken).toBe(false);
    expect(pocket.pocket).toBeGreaterThan(0.8);
    expect(crestAt(def, setWave, time, peakX + 30, deep).pocket).toBe(0);
  });

  it("lets small waves cross the bar and break in the shallows", () => {
    const small: Wave = { start: 0, height: 0.6, set: false };
    expect(crestAt(def, small, arrival(peakZ - 3), peakX, deep).broken).toBe(false);
    expect(crestAt(def, small, arrival(peakZ - 3), peakX, 0.5).broken).toBe(true);
  });

  it("keeps the channel unbroken until the shallows", () => {
    const x = (def.channel[0] + def.channel[1]) / 2;
    expect(barLine(def, x)).toBe(-Infinity);
    expect(crestAt(def, setWave, arrival(130), x, 6).broken).toBe(false);
    expect(crestAt(def, setWave, arrival(118), x, 1).broken).toBe(true);
  });

  it("is louder in a set than in a lull", () => {
    const depthAtPeak = (z: number) => Math.max(0, -field.surfaceHeightAt(peakX, z));
    const waves = allWaves(600);
    const set = waves.find((wave) => wave.set && wave.height > 1.8);
    expect(set).toBeDefined();
    const loud = surfRoar(def, set!.start + arrival(peakZ) + 0.5, depthAtPeak);
    let quietest = 1;
    for (let time = 100; time < 600; time += 0.5) quietest = Math.min(quietest, surfRoar(def, time, depthAtPeak));
    expect(loud).toBeGreaterThan(0.6);
    expect(quietest).toBeLessThan(0.35);
  });
});

describe("the island's break", () => {
  it("raises a sandbar along the break line that stays well under the surface", () => {
    expect(barHeight(def, peakX, peakZ)).toBeCloseTo(-def.bar.depth, 6);
    expect(barHeight(def, peakX, peakZ + 3)).toBeLessThan(barHeight(def, peakX, peakZ - 3));
    for (let x = def.area.x[0]; x <= def.area.x[1]; x += 2) {
      const line = barLine(def, x);
      if (line === -Infinity) continue;
      expect(field.heightAt(x, line)).toBeLessThan(-1.5);
    }
  });

  it("keeps the seabed grid's far edge deep, so its clamp shows no shallow stripe", () => {
    for (let x = def.area.x[0]; x <= def.area.x[1]; x += 2) expect(field.heightAt(x, islandDef.gridRadius)).toBeLessThan(-7);
  });

  it("puts the lineup just outside the peak, in deep water", () => {
    const [x, z] = def.lineup.center;
    expect(z - def.lineup.radius).toBeGreaterThanOrEqual(peakZ);
    expect(Math.abs(x - peakX)).toBeLessThan(def.lineup.radius);
    expect(field.heightAt(x, z)).toBeLessThan(-2 * def.sets.height[1]);
  });

  it("answers the game's queries: height, slope, flow and whitewater", () => {
    const set = allWaves(600).find((wave) => wave.set && wave.height > 1.6)!;
    const at = set.start + arrival(peakZ + 6);
    const crestZ = peakZ + 6;
    expect(surf.height(at, peakX, crestZ)).toBeGreaterThan(1);
    // Ahead of the crest the surface climbs toward it, so it rises with Z.
    expect(surf.slope(at, peakX, crestZ - 1).z).toBeGreaterThan(0.2);
    expect(surf.broken(at, peakX, crestZ)).toBe(false);

    const later = set.start + arrival(130);
    const bore = surf.sample(later, peakX, 130);
    expect(bore.broken).toBe(true);
    expect(bore.flow).toBeLessThan(0);
    expect(surf.broken(later, peakX, 130)).toBe(true);
    expect(surf.height(at, 200, 140)).toBe(0);
  });

  it("runs whitewater to the sand after a set wave breaks", () => {
    const set = allWaves(600).find((wave) => wave.set)!;
    const shore = 126;
    expect(field.heightAt(peakX, shore)).toBeLessThan(0);
    expect(surf.sample(set.start + arrival(shore), peakX, shore).foam).toBeGreaterThan(0.5);
  });
});
