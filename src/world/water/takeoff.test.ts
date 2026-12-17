import { describe, expect, it } from "vitest";
import { popUpDuration, popUpGap } from "../../games/surf/takeoff";
import { startSurfer, stepSurfer, type Surfer, type SurfInput, type SurfWater } from "../../games/surf/water";
import { bakeHeightField } from "../terrain/heightField";
import { islandDef } from "../terrain/islandDef";
import { createSurfBreak, surfWaves } from "./surfBreak";

const def = islandDef.surf;
const ground = bakeHeightField(islandDef).surfaceHeightAt;
const sea = createSurfBreak(def, ground);
const set = surfWaves(def, 64).filter((wave) => wave.set);
const dt = 1 / 60;

function setup(gap: number, rate = 1, start = set[0].start, z = 153.2) {
  let time = start + (def.spawn - z - gap) / def.speed;
  const water: SurfWater = {
    ground, bounds: def.area, lineup: def.lineup, walk: (from) => from,
    sea: (x, z) => sea.sample(time, x, z),
    setCrests: (x, z) => sea.setCrests(time, x, z),
    waveSpeed: () => def.speed * rate,
    waveRate: () => rate,
    peakX: def.peak[0],
  };
  let surfer: Surfer = { ...startSurfer({ x: -3.4, y: 0, z }, Math.PI), mode: "sit", inLineup: true, wet: true };
  return {
    read: () => surfer,
    advance(input: Partial<SurfInput> = {}, frames = 1) {
      for (let frame = 0; frame < frames; frame++) {
        time += dt * rate;
        surfer = stepSurfer(surfer, { paddle: false, steer: 0, ...input }, water, dt);
      }
      return surfer;
    },
    crest: () => sea.setCrests(time, surfer.x, surfer.z).find((wave) => wave.start === start),
  };
}

describe("take-off at the island break", () => {
  it("turns and drifts at the lineup without starting to paddle", () => {
    const ride = setup(4);
    const turned = ride.advance({ steer: 1 }, 50);
    expect(turned.mode).toBe("sit");
    expect(turned.heading).toBeLessThan(Math.PI - 1.5);
    const drifted = ride.advance({}, 50);
    expect(drifted.z).toBeLessThan(turned.z);
    expect(drifted.speed).toBe(0);
    expect(drifted.cue).toBe("turn");
  });

  it.each([1, 0.2])("catches an unbroken set wave and stands at sea-clock rate %s", (rate) => {
    for (const wave of set) {
      const ride = setup(3, rate, wave.start);
      for (let frame = 0; frame < 720 && ride.read().cue !== "pop"; frame++) ride.advance({ paddle: true });
      expect(ride.read().cue).toBe("pop");
      const crest = ride.crest();
      expect(crest?.broken).toBe(false);
      expect(crest?.face).toBeGreaterThan(0.2);
      const caught = ride.advance({ paddle: true, pop: true });
      expect(caught.mode).toBe("takeoff");
      expect(caught.takeoff?.start).toBe(wave.start);
      const standing = ride.advance({}, Math.ceil(popUpDuration / dt));
      expect(standing.mode).toBe("ride");
      expect(standing.ride?.waveStart).toBe(wave.start);
      expect(standing.z).toBeLessThan(caught.z);
      // A board caught far out rides up the face toward where the drop starts.
      const gap = caught.takeoff?.gap ?? 0;
      const standingGap = (ride.crest()?.z ?? 0) - standing.z;
      expect(standingGap).toBeLessThanOrEqual(gap + 0.05);
      expect(standingGap).toBeGreaterThanOrEqual(Math.min(gap, popUpGap) - 0.05);
      expect(ride.advance({}, 70).mode).not.toBe("takeoff");
    }
  });

  it.each([0, 0.6])("catches every set from the lineup's centre when paddling starts %s s after the cue", (delay) => {
    for (const wave of set) {
      const ride = setup(8, 1, wave.start, def.lineup.center[1]);
      let cued: number | null = null;
      let popped = false;
      for (let frame = 0; frame < 900 && !ride.read().takeoff && ride.read().mode !== "wipeout"; frame++) {
        if (cued === null && ride.read().cue === "paddle") cued = frame;
        const paddle = cued !== null && frame >= cued + delay / dt;
        const pop: boolean = !popped && ride.read().cue === "pop";
        popped ||= pop;
        ride.advance({ paddle, pop });
      }
      expect(ride.read().takeoff?.start).toBe(wave.start);
    }
  });

  it("still catches when the thumb leaves Paddle to tap Pop up", () => {
    for (const wave of set) {
      const ride = setup(8, 1, wave.start, def.lineup.center[1]);
      for (let frame = 0; frame < 900 && ride.read().cue !== "pop"; frame++) ride.advance({ paddle: ride.read().cue === "paddle" || ride.read().mode === "paddle" });
      expect(ride.read().cue).toBe("pop");
      ride.advance({}, Math.round(0.3 / dt));
      expect(ride.advance({ pop: true }).takeoff?.start).toBe(wave.start);
    }
  });

  it("asks for paddling only while the wave can still be caught", () => {
    expect(setup(4.5).advance().cue).toBe("paddle");
    expect(setup(0.3).advance().cue).toBe("wait");
  });

  it("shows the opening window over an earlier miss", () => {
    const ride = setup(4.5);
    for (let frame = 0; frame < 300 && (ride.crest()?.z ?? 0) - ride.read().z > 3; frame++) ride.advance({ paddle: true });
    expect(ride.advance({ paddle: true, pop: true }).cue).toBe("miss");
    for (let frame = 0; frame < 300 && ride.read().cue !== "pop"; frame++) ride.advance({ paddle: true });
    expect(ride.read()).toMatchObject({ cue: "pop", mode: "paddle" });
    expect(ride.read().missTime).toBeGreaterThan(0);
    expect(ride.advance({ paddle: true, pop: true }).mode).toBe("takeoff");
  });

  it("misses a wave early and requires a fresh press when the catch window opens", () => {
    const ride = setup(4);
    expect(ride.advance({ pop: true }).cue).toBe("miss");
    expect(ride.advance({ pop: true, paddle: true }, 200).takeoff).toBeNull();
  });

  it("does not mistake a lull wave for a set", () => {
    const lull = surfWaves(def, 83).find((wave) => !wave.set)!;
    const ride = setup(0.9, 1, lull.start);
    expect(ride.crest()).toBeUndefined();
    expect(ride.advance({ pop: true }).cue).toBe("miss");
  });

  it("noses under when the face lifts the board before it has paddle speed", () => {
    const ride = setup(1.05);
    expect(ride.crest()?.broken).toBe(false);
    expect(ride.advance({ pop: true })).toMatchObject({ mode: "wipeout", fall: "nose-dive", speed: 0 });
    expect(ride.advance({}, 95).mode).not.toBe("wipeout");
  });

  it("goes over the falls if the crest passes before the pop-up", () => {
    const ride = setup(-0.2);
    expect(ride.advance({ pop: true })).toMatchObject({ mode: "wipeout", fall: "over-falls" });
  });
});
