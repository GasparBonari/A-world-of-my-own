import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { dampPlayerFocus, keepTrackedInFrame } from "./cameraFollow";

describe("dampPlayerFocus", () => {
  it.each([3.5, 6.5])("follows at %s m/s and settles without overshooting", (speed) => {
    const focus = new Vector3();
    const player = { position: { x: 0, y: 1, z: 0 }, velocity: { x: speed, z: -speed / 2 } };
    const delta = 1 / 60;

    for (let frame = 0; frame < 60; frame++) {
      player.position.x += player.velocity.x * delta;
      player.position.z += player.velocity.z * delta;
      dampPlayerFocus(focus, player, delta, false);
    }

    expect(focus.x).toBeGreaterThan(player.position.x - 1);
    expect(focus.x).toBeLessThan(player.position.x);
    player.velocity = { x: 0, z: 0 };

    for (let frame = 0; frame < 60; frame++) {
      const { x, z } = focus;
      dampPlayerFocus(focus, player, delta, false);
      expect(focus.x).toBeGreaterThanOrEqual(x);
      expect(focus.x).toBeLessThanOrEqual(player.position.x);
      expect(focus.z).toBeLessThanOrEqual(z);
      expect(focus.z).toBeGreaterThanOrEqual(player.position.z);
    }
    expect(focus.distanceTo(new Vector3().copy(player.position))).toBeLessThan(0.01);
  });

  it("uses resolved movement for horizontal lead and omits the lead with reduced motion", () => {
    const player = { position: { x: 2, y: 1, z: 3 }, velocity: { x: 5, z: -2 } };
    const focus = new Vector3().copy(player.position);
    const reduced = focus.clone();
    for (let frame = 0; frame < 90; frame++) {
      dampPlayerFocus(focus, player, 1 / 60, false);
      dampPlayerFocus(reduced, player, 1 / 60, true);
    }
    expect(focus.x).toBeCloseTo(2.5);
    expect(focus.z).toBeCloseTo(2.8);
    expect(focus.y).toBe(1);
    expect(reduced).toMatchObject(player.position);
  });
});

describe("keepTrackedInFrame", () => {
  const right = new Vector3(Math.SQRT1_2, 0, -Math.SQRT1_2);
  const up = new Vector3(0, 1, 0);

  it("leaves an offset that already keeps the target inside the frame", () => {
    const offset = new Vector3(2, 1, -2);
    expect(keepTrackedInFrame(offset.clone(), right, up, 6, 10, 2)).toEqual(offset);
  });

  it("limits each view axis separately and keeps the depth component", () => {
    const depth = new Vector3(Math.SQRT1_2, 0, Math.SQRT1_2).multiplyScalar(3);
    const offset = right.clone().multiplyScalar(-7).addScaledVector(up, 1).add(depth);
    const clamped = keepTrackedInFrame(offset, right, up, 6, 10, 2);
    expect(clamped.dot(right)).toBeCloseTo(-4);
    expect(clamped.dot(up)).toBeCloseTo(1);
    expect(clamped.dot(depth.normalize())).toBeCloseTo(3);
  });

  it("centres the target when the frame is narrower than both margins", () => {
    expect(keepTrackedInFrame(new Vector3(5, 0, -5), right, up, 1.5, 10, 2).dot(right)).toBeCloseTo(0);
  });
});
