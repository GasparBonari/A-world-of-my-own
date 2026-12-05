import { describe, expect, it } from "vitest";
import { createColliderIndex } from "../collision/colliders";
import { canStepTo, createPlayerState, stepPlayer, type PlayerWorld } from "./controller";

const flat: PlayerWorld = {
  nearby: createColliderIndex([]),
  sampleGround: () => ({ height: 0, slope: 0 }),
};
const spawn = createPlayerState({ position: { x: 0, y: 0, z: 0 }, facing: 0 });
const east = { move: { x: 1, z: 0 }, run: false };

describe("stepPlayer", () => {
  it("accelerates to walk and run speeds, turns, and returns to idle", () => {
    let player = stepPlayer(spawn, east, flat, 0.05);
    expect(player.velocity.x).toBeCloseTo(1.1);
    expect(player.facing).toBeGreaterThan(0);
    expect(player.facing).toBeLessThan(Math.PI / 2);
    for (let i = 0; i < 10; i++) player = stepPlayer(player, east, flat, 0.05);
    expect(player.velocity.x).toBeCloseTo(3.5);
    expect(player.state).toBe("walk");
    for (let i = 0; i < 10; i++) player = stepPlayer(player, { ...east, run: true }, flat, 0.05, true);
    expect(player.velocity.x).toBeCloseTo(6.5);
    expect(player.facing).toBeCloseTo(Math.PI / 2);
    expect(player.state).toBe("run");
    for (let i = 0; i < 10; i++) {
      player = stepPlayer(player, { move: { x: 0, z: 0 }, run: false }, flat, 0.05);
    }
    expect(player.velocity.x).toBeCloseTo(0);
    expect(player.state).toBe("idle");
  });

  it("does not tunnel through a thin wall at run speed during a slow frame", () => {
    const nearby = createColliderIndex([{ shape: "box", x: 0, z: 0, halfX: 0.012, halfZ: 2, yaw: 0 }]);
    let player = { ...spawn, position: { x: -0.5, y: 0, z: 0 }, velocity: { x: 6.5, z: 0 } };
    for (let frame = 0; frame < 5; frame++) {
      player = stepPlayer(player, { ...east, run: true }, { ...flat, nearby }, 0.1);
    }
    expect(player.position.x).toBeCloseTo(-0.362);
    expect(player.state).toBe("idle");
  });

  it("follows a walkable slope and redirects movement along a cliff", () => {
    const player = stepPlayer(spawn, east, {
      ...flat, sampleGround: (x) => ({ height: x, slope: 50 * Math.PI / 180 }),
    }, 0.1);
    expect(player.position.x).toBeGreaterThan(0);
    expect(player.position.y).toBeCloseTo(player.position.x);
    const diagonal = { move: { x: Math.SQRT1_2, z: Math.SQRT1_2 }, run: false };
    const slide = stepPlayer(spawn, diagonal, {
      ...flat, sampleGround: (x) => ({ height: x, slope: x > 0 ? Math.PI / 3 : 0 }),
    }, 0.1);
    expect(slide.position.x).toBe(0);
    expect(slide.position.z).toBeGreaterThan(0);
  });

  it("wades up to the water limit and stops at deeper or missing ground", () => {
    const wading = { ...spawn, position: { ...spawn.position, y: -0.3 } };
    const player = stepPlayer(wading, east, {
      ...flat, sampleGround: (x) => ({ height: x < 0.15 ? -0.4 : -0.41, slope: 0 }),
    }, 0.1);
    expect(player.position.x).toBeGreaterThan(0);
    expect(player.position.x).toBeLessThan(0.15);
    expect(player.position.y).toBe(-0.4);
    expect(stepPlayer(player, east, { ...flat, sampleGround: () => undefined }, 0.1).position)
      .toEqual(player.position);
  });

  it("wades a river's edge and stops at its deep channel", () => {
    const bank = { ...spawn, position: { ...spawn.position, y: 7.7 } };
    const river = (x: number) => ({ height: x < 0.15 ? 7.7 : 7.5, slope: 0, water: 8 });
    const player = stepPlayer(bank, east, { ...flat, sampleGround: river }, 0.1);
    expect(player.position.x).toBeGreaterThan(0);
    expect(player.position.x).toBeLessThan(0.15);
    // Below sea level the sea sets the water line.
    expect(canStepTo({ height: -0.3, slope: 0, water: -0.4 }, -0.3)).toBe(true);
    expect(canStepTo({ height: -0.5, slope: 0, water: -0.4 }, -0.3)).toBe(false);
  });

  it("climbs a stair tread and blocks a jump onto a raised deck", () => {
    const stair = stepPlayer(spawn, east, { ...flat, sampleGround: () => ({ height: 1 / 6, slope: 0 }) }, 0.1);
    expect(stair.position.y).toBeCloseTo(1 / 6);
    const deck = stepPlayer(spawn, east, { ...flat, sampleGround: () => ({ height: 0.5, slope: 0 }) }, 0.1);
    expect(deck.position).toEqual(spawn.position);
  });
});
