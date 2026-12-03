import { Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { dampPlayerFocus } from "./cameraFollow";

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
