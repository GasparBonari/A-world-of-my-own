import { describe, expect, it } from "vitest";
import { diveDuration, startSurfer, stepSurfer, type SurfWater } from "../../games/surf/water";
import { bakeHeightField } from "../terrain/heightField";
import { islandDef } from "../terrain/islandDef";
import { createSurfBreak, surfWaves } from "./surfBreak";

describe("the island paddle-out", () => {
  const { surf } = islandDef;
  const ground = bakeHeightField(islandDef).surfaceHeightAt;
  const waves = createSurfBreak(surf, ground);

  it("keeps the river-mouth channel clear of breaking fronts offshore while the peak breaks", () => {
    const time = 14;
    const wave = surfWaves(surf, time).find((wave) => wave.set)!;
    const z = surf.spawn - surf.speed * (time - wave.start);
    const channelX = (surf.channel[0] + surf.channel[1]) / 2;
    const channel = waves.sample(time, channelX, z);
    const peak = waves.sample(time, surf.peak[0], z);
    expect(channel.lift).toBeGreaterThan(0.5);
    expect(channel.boreStart).toBeNull();
    expect(peak.bore).toBeGreaterThan(1.45);
    expect(peak.boreStart).toBe(wave.start);
    expect(channel.flow).toBeGreaterThan(peak.flow);
  });

  it.each([0, 10, 20])("reaches the lineup within 15–30 seconds of paddling on a set from t=%s", (startTime) => {
    const rack = { x: 7.8646, z: 107.1007 };
    const [x, z] = surf.lineup.center;
    const dt = 1 / 60;
    let time = startTime;
    let paddlingFrom: number | undefined;
    let diveUntil = startTime;
    let divedThrough = false;
    const water: SurfWater = {
      ground, sea: (x, z) => waves.sample(time, x, z), bounds: surf.area, lineup: surf.lineup,
      setCrests: (x, z) => waves.setCrests(time, x, z),
      waveSpeed: () => surf.speed,
      waveRate: () => 1,
      peakX: surf.peak[0],
      walk: (from, movement, allows) => {
        const to = { x: from.x + movement.x, z: from.z + movement.z };
        return allows(to) ? to : from;
      },
    };
    let surfer = startSurfer({ ...rack, y: ground(rack.x, rack.z) }, Math.atan2(x - rack.x, z - rack.z));
    while (time < startTime + 40 && surfer.mode !== "sit") {
      if (surfer.mode === "paddle") {
        paddlingFrom ??= time;
        // A repeatable input trace with the same lead a player sees ahead of the board.
        const lead = 0.65;
        const ahead = lead * surfer.speed;
        const incoming = waves.sample(time + lead, surfer.x + Math.sin(surfer.heading) * ahead, surfer.z + Math.cos(surfer.heading) * ahead);
        if (incoming.bore && surfer.bore === "clear" && surfer.diveTime === null && !surfer.diveHeld) diveUntil = time + diveDuration;
      }
      surfer = stepSurfer(surfer, { paddle: true, steer: 0, dive: time < diveUntil }, water, dt);
      divedThrough ||= surfer.bore === "under";
      time += dt;
    }
    expect(surfer.mode).toBe("sit");
    expect(divedThrough).toBe(true);
    expect(time - (paddlingFrom ?? time)).toBeGreaterThanOrEqual(15);
    expect(time - (paddlingFrom ?? time)).toBeLessThanOrEqual(30);
  });
});
