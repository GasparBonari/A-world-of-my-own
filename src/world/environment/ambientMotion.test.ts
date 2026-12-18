import { describe, expect, it } from "vitest";
import {
  advanceAmbience, ambientFrame, beamQuads, campfirePuffs, campfireSparks, firefliesPerSwarm, flameTongues, flockBirds,
  flockCrossing, gullsPerFlock, mistVeils, sampleBeam, sampleButterfly, sampleCampfireSmoke,
  sampleDragonfly, sampleFirefly, sampleFlame, sampleFlock, sampleGull, sampleLeaf, sampleLeap,
  sampleRaptor, sampleSmoke, sampleSnowfall, sampleSpark, sampleSpray, sampleSummitCloud, sampleSurf, smokePuffs,
  sprayPuffs, surfPuffs,
} from "./ambientMotion";

describe("cabin ambience", () => {
  it("holds the current pose with reduced motion and caps long frame gaps", () => {
    expect(advanceAmbience(2, 0.025, true)).toBe(2);
    expect(advanceAmbience(2, 5, false)).toBeCloseTo(2.05);
  });

  it("steps the puffs and staggers their rise from the flue", () => {
    expect(ambientFrame(0.01)).toBe(ambientFrame(0.09));
    expect(ambientFrame(0.1)).toBe(1);
    const plume = Array.from({ length: smokePuffs }, (_, index) => sampleSmoke(0, index));
    expect(plume.map(({ y }) => y)).toEqual(plume.map(({ y }) => y).sort((a, b) => a - b));
    expect(plume[0].y).toBeLessThan(0.5);
    expect(plume.at(-1)!.size).toBeGreaterThan(plume[0].size);
    expect(plume.at(-1)!.opacity).toBeLessThan(plume[0].opacity);
    expect(sampleSmoke(43, 0).y).toBeLessThan(0.2);
  });

  it("flaps and stays within reach of its flower patch", () => {
    expect(sampleButterfly(1, 0).wings).not.toBe(sampleButterfly(0, 0).wings);
    for (let frame = 0; frame < 100; frame++) {
      const { x, y, z } = sampleButterfly(frame, 2);
      expect(Math.abs(x)).toBeLessThanOrEqual(0.68);
      expect(Math.abs(y)).toBeLessThanOrEqual(0.21);
      expect(Math.abs(z)).toBeLessThanOrEqual(0.42);
    }
  });

  it("throws spray up from the plunge pool and drifts it downstream", () => {
    for (let frame = 0; frame < 200; frame++) {
      for (let index = 0; index < sprayPuffs + mistVeils; index++) {
        const { along, across, y, size, opacity } = sampleSpray(frame, index, 7.6);
        expect(y).toBeGreaterThan(0);
        expect(y).toBeLessThan(7.6 * 0.5);
        expect(Math.abs(across)).toBeLessThan(1.5);
        expect(along).toBeGreaterThan(-0.5);
        expect(size).toBeGreaterThan(0.4);
        expect(opacity).toBeGreaterThanOrEqual(0);
        expect(opacity).toBeLessThanOrEqual(1);
      }
    }
    const young = sampleSpray(0, 0, 7.6);
    const older = sampleSpray(8, 0, 7.6);
    expect(older.along).toBeGreaterThan(young.along);
  });

  it("flickers the campfire through stepped shapes that stand on the fire", () => {
    for (let index = 0; index < flameTongues; index++) {
      const shapes = new Set<number>();
      for (let frame = 0; frame < 12; frame++) {
        const { y, height, width, shape } = sampleFlame(frame, index);
        expect(y).toBeCloseTo(height / 2);
        expect(height).toBeGreaterThan(width);
        expect(height).toBeLessThan(1.5);
        shapes.add(shape);
      }
      expect(shapes.size).toBe(6);
    }
    expect(sampleFlame(0, 0).height).not.toBe(sampleFlame(1, 0).height);
  });

  it("starts campfire smoke above the flames", () => {
    for (let frame = 0; frame < 100; frame++) {
      for (let index = 0; index < campfirePuffs; index++) {
        const { y, size } = sampleCampfireSmoke(frame, index);
        expect(y).toBeGreaterThan(0.85);
        expect(size).toBeLessThan(1.4);
      }
    }
  });

  it("turns the lighthouse beam in 15° steps with two opposite beams", () => {
    const step = Math.PI / 12;
    const headings = new Set<number>();
    for (let frame = 0; frame < 200; frame++) {
      const [first, , second] = Array.from({ length: beamQuads }, (_, index) => sampleBeam(frame, index));
      expect(first.yaw / step).toBeCloseTo(Math.round(first.yaw / step), 9);
      expect(second.yaw - first.yaw).toBeCloseTo(Math.PI, 9);
      headings.add(first.yaw);
    }
    expect(headings.size).toBe(24);
    expect(sampleBeam(0, 0).yaw).toBe(sampleBeam(4, 0).yaw);
    expect([0, 1, 2, 3].map((index) => sampleBeam(0, index).upright)).toEqual([false, true, false, true]);
  });

  it("holds the beam still with reduced motion", () => {
    const time = advanceAmbience(3.2, 0.5, true);
    expect(sampleBeam(ambientFrame(time), 0)).toEqual(sampleBeam(ambientFrame(3.2), 0));
  });
});

describe("snow ambience", () => {
  it("keeps most of the summit's clouds solid, growing and shrinking them instead of dithering", () => {
    const clouds = 5;
    for (let frame = 0; frame < 1200; frame += 7) {
      const collar = Array.from({ length: clouds }, (_, index) => sampleSummitCloud(frame, index, clouds));
      expect(collar.filter(({ opacity }) => opacity === 1).length).toBeGreaterThanOrEqual(3);
      for (const { drift, scale, growth, opacity } of collar) {
        expect(Math.abs(drift)).toBeLessThanOrEqual(2);
        expect(scale).toBeCloseTo(0.35 + 0.65 * growth);
        expect(growth).toBeGreaterThanOrEqual(0);
        expect(growth).toBeLessThanOrEqual(1);
        // Only a cloud near its smallest is see-through.
        if (opacity < 1) expect(scale).toBeLessThan(0.6);
      }
    }
    // It forms upwind and leaves downwind.
    expect(sampleSummitCloud(0, 0, 1).drift).toBeLessThan(sampleSummitCloud(150, 0, 1).drift);
    // Every cloud shows in the held frame of reduced motion.
    for (let index = 0; index < clouds; index++) expect(sampleSummitCloud(0, index, clouds).opacity).toBeGreaterThan(0.5);
  });

  it("drops each flake from its cloud's base to the ground and starts it again at the base", () => {
    const flakes = 24;
    const drop = 12;
    // Gathered, then asserted once: an expect per frame made this test time out under load.
    const strays: string[] = [];
    for (let index = 0; index < flakes; index++) {
      let falling = 0;
      for (let frame = 0; frame < 400; frame++) {
        const { fall, born, x, z, size } = sampleSnowfall(frame, index, drop);
        if (!(fall >= 0 && fall < drop)) strays.push(`flake ${index} frame ${frame}: fall ${fall}`);
        if (!(born <= frame)) strays.push(`flake ${index} frame ${frame}: born ${born}`);
        if (!(Math.hypot(x, z) < 0.6)) strays.push(`flake ${index} frame ${frame}: drift ${x}, ${z}`);
        if (!(size < 0.25)) strays.push(`flake ${index} frame ${frame}: size ${size}`);
        const next = sampleSnowfall(frame + 1, index, drop);
        if (next.fall > fall) {
          falling++;
          // toBeCloseTo's default precision.
          if (!(Math.abs(next.born - born) < 0.005)) strays.push(`flake ${index} frame ${frame}: reborn mid-fall`);
        }
      }
      // Only the return to the cloud base, every 13–20 s, breaks the fall.
      if (!(falling > 395)) strays.push(`flake ${index}: falls on only ${falling} of 400 frames`);
    }
    expect(strays).toEqual([]);
    // Staggered, so the flakes never fall as one sheet.
    const falls = Array.from({ length: flakes }, (_, index) => sampleSnowfall(0, index, drop).fall);
    expect(Math.max(...falls) - Math.min(...falls)).toBeGreaterThan(drop * 0.8);
  });
});

describe("small life", () => {
  const frames = Array.from({ length: 1000 }, (_, frame) => frame);

  it("samples the same pose for the same frame, so reduced motion holds every sprite", () => {
    const pose = (frame: number) => [
      sampleGull(frame, 1), sampleRaptor(frame), sampleFlock(frame, 2), sampleLeap(frame, 3), sampleFirefly(frame, 4),
      sampleDragonfly(frame, 5), sampleLeaf(frame, 6), sampleSpark(frame, 1), sampleSurf(frame, 0, 2, 2.5),
    ];
    const held = ambientFrame(advanceAmbience(3.2, 0.5, true));
    expect(pose(held)).toEqual(pose(ambientFrame(3.2)));
    expect(pose(33)).not.toEqual(pose(34));
  });

  it("keeps gulls gliding on loops around their flock, flapping only now and then", () => {
    for (let index = 0; index < gullsPerFlock; index++) {
      let gliding = 0;
      for (const frame of frames) {
        const { x, y, z, wings } = sampleGull(frame, index);
        expect(Math.hypot(x, z)).toBeLessThanOrEqual(11);
        expect(Math.abs(y)).toBeLessThanOrEqual(1.2);
        if (wings === 0.55) gliding++;
      }
      expect(gliding / frames.length).toBeGreaterThan(0.8);
    }
  });

  it("circles the raptor on flat wings", () => {
    for (const frame of frames) {
      const { x, z, wings } = sampleRaptor(frame);
      expect(Math.hypot(x, z)).toBeCloseTo(16);
      expect(wings).toBeLessThan(0.2);
    }
  });

  it("flies the flock across in a V, then leaves the sky empty until the next crossing", () => {
    const leader = sampleFlock(0, 0)!;
    expect([leader.t, leader.back, Math.abs(leader.across)]).toEqual([0, 0, 0]);
    const wings = Array.from({ length: flockBirds }, (_, index) => sampleFlock(100, index)!);
    for (const { back, across } of wings.slice(1)) expect(back).toBeCloseTo(Math.abs(across) / 1.3 * 1.6);
    expect(new Set(wings.map(({ across }) => Math.sign(across)))).toEqual(new Set([-1, 0, 1]));
    expect(sampleFlock(flockCrossing.frames - 1, 0)!.t).toBeLessThan(1);
    expect(sampleFlock(flockCrossing.frames, 0)).toBeUndefined();
    expect(sampleFlock(flockCrossing.every - 1, 4)).toBeUndefined();
    expect(sampleFlock(flockCrossing.every + 10, 0)!.t).toBeCloseTo(sampleFlock(10, 0)!.t);
  });

  it("leaps each fish out and back in a second, splashing where it leaves and lands", () => {
    for (let index = 0; index < 6; index++) {
      const leaps = frames.map((frame) => sampleLeap(frame, index));
      const airborne = leaps.filter(({ phase }) => phase < 1);
      // Out of the water for one second in five to nine.
      expect(airborne.length / leaps.length).toBeGreaterThan(0.1);
      expect(airborne.length / leaps.length).toBeLessThan(0.21);
      for (const { y } of airborne) expect(y).toBeGreaterThanOrEqual(0);
      expect(Math.max(...airborne.map(({ y }) => y))).toBeCloseTo(0.7, 1);
      const splashing = leaps.filter(({ splash }) => splash > 0);
      for (const { phase } of splashing) expect(phase < 0.3 || (phase >= 0.9 && phase < 1.4)).toBe(true);
    }
  });

  it("keeps fireflies low around their swarm, blinking", () => {
    for (let index = 0; index < firefliesPerSwarm; index++) {
      const glows = new Set<number>();
      for (const frame of frames) {
        const { x, y, z, glow } = sampleFirefly(frame, index);
        expect(Math.hypot(x, z)).toBeLessThan(6);
        expect(y).toBeGreaterThan(0.2);
        expect(y).toBeLessThan(1.6);
        glows.add(glow);
      }
      expect(glows).toEqual(new Set([1, 0.4, 0]));
    }
  });

  it("hovers dragonflies just above the water and darts them between spots", () => {
    for (let index = 0; index < 4; index++) {
      for (const frame of frames) {
        const { x, y, z, wings } = sampleDragonfly(frame, index);
        expect(Math.hypot(x, z)).toBeLessThanOrEqual(1.8);
        expect(y).toBeGreaterThan(0.4);
        expect(y).toBeLessThan(0.8);
        expect(wings).toBe(frame % 2);
      }
    }
    const still = sampleDragonfly(10, 0);
    expect(sampleDragonfly(11, 0)).toMatchObject({ x: still.x, z: still.z });
  });

  it("drops leaves from the crown downwind to the ground, turning over", () => {
    for (let index = 0; index < 6; index++) {
      const fall = frames.slice(0, 80).map((frame) => sampleLeaf(frame, index));
      for (const { y, size, flip } of fall) {
        expect(y).toBeGreaterThanOrEqual(0);
        expect(y).toBeLessThanOrEqual(5.5);
        expect(size).toBeLessThanOrEqual(0.42);
        expect(Math.abs(flip)).toBeLessThanOrEqual(1);
      }
      const top = fall.reduce((high, leaf) => leaf.y > high.y ? leaf : high);
      const bottom = fall.reduce((low, leaf) => leaf.y < low.y ? leaf : low);
      expect(bottom.x - top.x).toBeGreaterThan(2);
    }
  });

  it("raises sparks from the fire as they cool", () => {
    for (let index = 0; index < campfireSparks; index++) {
      for (const frame of frames.slice(0, 13)) {
        const now = sampleSpark(frame, index);
        const next = sampleSpark(frame + 1, index);
        // Each spark rises and cools until it wraps back into the fire.
        if (next.heat < now.heat) expect(next.y).toBeGreaterThan(now.y);
        expect(now.y).toBeGreaterThanOrEqual(0.7);
      }
    }
  });

  it("throws surf up around a sea stack after each wave, nothing between waves", () => {
    for (let stack = 0; stack < 6; stack++) {
      const waves = frames.map((frame) => sampleSurf(frame, 0, stack, 2.5));
      expect(waves.some((puff) => puff === undefined)).toBe(true);
      const puffs = waves.filter((puff) => puff !== undefined);
      expect(puffs.length).toBeGreaterThan(200);
      for (const { x, y, z, opacity } of puffs) {
        expect(Math.hypot(x, z)).toBeGreaterThanOrEqual(2.5);
        expect(y).toBeGreaterThan(0);
        expect(opacity).toBeLessThanOrEqual(1);
      }
    }
    // The puffs of one wave spread around the stack.
    const around = Array.from({ length: surfPuffs }, (_, index) => sampleSurf(5, index, 0, 2.5)
      ?? sampleSurf(25, index, 0, 2.5) ?? sampleSurf(45, index, 0, 2.5));
    const angles = around.map((puff) => Math.atan2(puff!.z, puff!.x));
    expect(new Set(angles.map((angle) => angle.toFixed(2))).size).toBe(surfPuffs);
  });
});
