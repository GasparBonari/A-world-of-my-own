import { Euler, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import { dimetric, yawForView } from "../world/engine/cameraPresets";
import { nearestTurn, northTurn } from "./compassTurn";

/** Where north lands on screen, in degrees clockwise from up, for a camera with this yaw. */
function screenNorth(yaw: number) {
  const rotation = new Euler(-0.5, yaw, 0, "YXZ");
  const forward = new Vector3(0, 0, -1).applyEuler(rotation).setY(0).normalize();
  const right = new Vector3(1, 0, 0).applyEuler(rotation).setY(0).normalize();
  const north = new Vector3(0, 0, -1);
  return Math.atan2(north.dot(right), north.dot(forward)) * 180 / Math.PI;
}

const sameAngle = (a: number, b: number) => expect(Math.abs(nearestTurn(a, b) - a)).toBeLessThan(1e-9);

describe("northTurn", () => {
  it("matches the diorama camera in all four views", () => {
    expect(dimetric.yawDeg).toBe(45);
    for (const view of [0, 1, 2, 3]) sameAngle(northTurn("diorama", view, 0), screenNorth(yawForView(view)));
  });

  it("follows the Explore yaw, whatever the diorama view", () => {
    for (const yaw of [0, 0.4, 2, -2.5, 7]) sameAngle(northTurn("explore", 3, yaw), screenNorth(yaw));
  });
});

describe("nearestTurn", () => {
  it("takes the short way round", () => {
    expect(nearestTurn(315, 45)).toBe(405);
    expect(nearestTurn(45, 315)).toBe(-45);
    expect(nearestTurn(720, 10)).toBe(730);
    expect(nearestTurn(-350, 0)).toBe(-360);
  });
});
