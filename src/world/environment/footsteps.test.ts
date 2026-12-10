import { describe, expect, it } from "vitest";
import type { HeightField } from "../terrain/heightField";
import {
  clearFootsteps, createFootsteps, footholdAt, printLife, printOpacity, puffLife, samplePuff, stepFootsteps,
  type Footing,
} from "./footsteps";

const flat = (height: number, up = 1) => ({
  surfaceHeightAt: () => height,
  normalAt: () => ({ x: Math.sqrt(1 - up * up), y: up, z: 0 }),
}) as unknown as HeightField;
const beach = [0.72, 0.92] as const;
const dry = () => undefined;

describe("footholdAt", () => {
  it("finds sand on the low south shore and grass inland", () => {
    expect(footholdAt(flat(1.5), beach, dry, 0, 80, 1.5)?.ground).toBe("sand");
    expect(footholdAt(flat(6), beach, dry, 0, 80, 6)?.ground).toBe("grass");
    expect(footholdAt(flat(4), beach, dry, -60, 0, 4)?.ground).toBe("grass");
  });

  it("finds nothing on rock, snow, water, floors or the wave-washed shore", () => {
    expect(footholdAt(flat(6, 0.8), beach, dry, -60, 0, 6)).toBeNull();
    expect(footholdAt(flat(20), beach, dry, -60, 0, 20)).toBeNull();
    expect(footholdAt(flat(4), beach, () => 4.3, -60, 0, 4)).toBeNull();
    expect(footholdAt(flat(4), beach, dry, -60, 0, 4.6)).toBeNull();
    expect(footholdAt(flat(0.8), beach, dry, -60, 0, 0.8)).toBeNull();
  });
});

describe("stepFootsteps", () => {
  const ground = (kind: "sand" | "grass"): Footing => (_x, _z, feet) => ({ ground: kind, y: feet, normal: { x: 0, y: 1, z: 0 } });
  const walk = (footing: Footing, state = "run", metres = 6, fps = 10, speed = 6.5) => {
    const steps = createFootsteps();
    for (let frame = 0; frame * speed / fps <= metres; frame++) {
      stepFootsteps(steps, frame / fps, { position: { x: 0, y: 1, z: frame * speed / fps }, state }, footing);
    }
    return steps;
  };

  it("leaves alternating prints and no dust on sand", () => {
    const steps = walk(ground("sand"));
    const prints = steps.prints.filter(Boolean);
    expect(prints.length).toBe(4);
    expect(steps.puffs).toHaveLength(0);
    const sides = prints.sort((a, b) => a.z - b.z).map(({ x }) => Math.sign(x));
    expect(new Set(sides.slice(0, 2))).toEqual(new Set([-1, 1]));
    for (const { z } of prints) expect(z).toBeLessThanOrEqual(6.5);
  });

  it("raises dust but no prints running on grass", () => {
    const steps = walk(ground("grass"));
    expect(steps.prints.filter(Boolean)).toHaveLength(0);
    expect(steps.puffs.filter(Boolean).length).toBe(4);
  });

  it("leaves prints but no dust walking on sand, and nothing walking on grass", () => {
    const sand = walk(ground("sand"), "walk", 4, 10, 3.5);
    expect(sand.prints.filter(Boolean).length).toBeGreaterThan(0);
    expect(sand.puffs).toHaveLength(0);
    const grass = walk(ground("grass"), "walk", 4, 10, 3.5);
    expect(grass.prints).toHaveLength(0);
    expect(grass.puffs).toHaveLength(0);
  });

  it("marks nothing standing still, off the ground, or across a jump", () => {
    expect(walk(ground("grass"), "idle").puffs).toHaveLength(0);
    expect(walk(() => null).puffs).toHaveLength(0);
    expect(walk(ground("grass"), "run", 40, 1, 6.5).puffs).toHaveLength(0);
    expect(walk(ground("sand"), "run", 40, 1, 6.5).prints).toHaveLength(0);
  });

  it("clears every mark", () => {
    const steps = walk(ground("sand"));
    Object.assign(steps, { puffs: walk(ground("grass")).puffs });
    clearFootsteps(steps);
    expect(steps.prints).toHaveLength(0);
    expect(steps.puffs).toHaveLength(0);
  });
});

describe("mark fading", () => {
  const mark = { ground: "sand", y: 1, normal: { x: 0, y: 1, z: 0 }, x: 0, z: 0, yaw: 0, born: 3 } as const;

  it("fades a print within two seconds", () => {
    expect(printOpacity(mark, 3.5)).toBe(1);
    expect(printOpacity(mark, 4.5)).toBeCloseTo(0.5);
    expect(printOpacity(mark, 3 + printLife)).toBe(0);
    expect(printOpacity(undefined, 3)).toBe(0);
  });

  it("lifts and thins a puff until it is gone", () => {
    const early = samplePuff(mark, 3.1);
    const late = samplePuff(mark, 3.4);
    expect(early && late && late.y > early.y && late.opacity < early.opacity && late.z < early.z).toBe(true);
    expect(samplePuff(mark, 3 + puffLife)).toBeNull();
  });
});
