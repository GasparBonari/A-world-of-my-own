import { describe, expect, it } from "vitest";
import {
  clearExplorePosition, createExploreOrbit, exploreLiftPitches, explorePitch, explorePosition, placeExploreCamera,
  segmentBoundsEntry, stepExploreOrbit,
} from "./exploreCamera";

const origin = { x: 0, y: 1, z: 0 };
const blank = { x: 0, y: 0, turn: 0, step: 0, dragging: false };
const wall = { min: { x: -1, y: 0, z: 3 }, max: { x: 1, y: 3, z: 4 } };
const flat = () => 0;

describe("explore orbit", () => {
  it("uses the same yaw convention as the diorama and follows angular input", () => {
    const { x, y, z } = explorePosition(origin, Math.PI / 2, explorePitch, 7);
    expect(x).toBeCloseTo(7 * Math.cos(explorePitch));
    expect(y).toBeCloseTo(1 + 7 * Math.sin(explorePitch));
    expect(z).toBeCloseTo(0);

    const orbit = createExploreOrbit(0);
    stepExploreOrbit(orbit, { ...blank, x: 100, turn: 1, step: -1 }, 0, false, 0.1, false);
    expect(orbit.targetYaw).toBeCloseTo(0.6 + Math.PI / 90);
    expect(orbit.yaw).toBeGreaterThan(0);
    expect(orbit.yaw).toBeLessThan(orbit.targetYaw);
  });

  it("clamps pitch in both directions", () => {
    const orbit = createExploreOrbit(0);
    stepExploreOrbit(orbit, { ...blank, y: 500 }, 0, false, 0.1, false);
    expect(orbit.targetPitch).toBeCloseTo(Math.PI / 3);
    stepExploreOrbit(orbit, { ...blank, y: -500 }, 0, false, 0.1, false);
    expect(orbit.targetPitch).toBeCloseTo(Math.PI / 36);
  });

  it("waits two seconds and recentres by the shortest arc only while moving forward", () => {
    const orbit = createExploreOrbit(Math.PI * 2 - 0.2);
    stepExploreOrbit(orbit, blank, -Math.PI + 0.2, true, 1.99, false);
    expect(orbit.targetYaw).toBeCloseTo(Math.PI * 2 - 0.2);
    stepExploreOrbit(orbit, blank, -Math.PI + 0.2, false, 0.02, false);
    expect(orbit.targetYaw).toBeCloseTo(Math.PI * 2 - 0.2);
    stepExploreOrbit(orbit, blank, -Math.PI + 0.2, true, 0.1, false);
    expect(orbit.targetYaw).toBeGreaterThan(Math.PI * 2 - 0.2);
    stepExploreOrbit(orbit, { ...blank, dragging: true }, 0, true, 0.1, false);
    expect(orbit.secondsSinceOrbit).toBe(0);
  });
});

describe("explore clearance", () => {
  it("raises the camera above terrain at its own position", () => {
    const desired = { x: 0, y: 2, z: 7 };
    expect(clearExplorePosition(origin, desired, (x, z) => x + z / 2, [])).toEqual({ ...desired, y: 4 });
  });

  it("pushes in before the wall with near-plane clearance", () => {
    const desired = { x: 0, y: 2, z: 7 };
    const position = clearExplorePosition(origin, desired, flat, [wall]);
    expect(position.z).toBeCloseTo(2.6, 1);
    expect(segmentBoundsEntry(origin, position, wall, 0.4)).toBeUndefined();
    expect(segmentBoundsEntry(origin, desired, wall)).toBeCloseTo(3 / 7);
    expect(segmentBoundsEntry(origin, { x: 0, y: 2, z: -7 }, wall)).toBeUndefined();
  });

  it("rejects a shortened arm raised into an overhang", () => {
    const overhang = { min: { x: -1, y: 2, z: 2 }, max: { x: 1, y: 3, z: 3 } };
    expect(clearExplorePosition(origin, { x: 0, y: 2, z: 7 }, (_, z) => z < 4 ? 2 : 0, [wall, overhang]))
      .toEqual(origin);
  });
});

describe("explore placement", () => {
  const place = (bounds: typeof wall) => placeExploreCamera(origin, origin, 0, explorePitch, 3.4, 1.8, flat, [bounds]);

  it("keeps a clear arm as it is", () => {
    expect(place({ min: { x: 5, y: 0, z: 5 }, max: { x: 6, y: 1, z: 6 } })).toMatchObject({ pitch: explorePitch, turn: 0 });
  });

  it("rises over furniture behind the player instead of turning", () => {
    // Below 75°, the arm meets its padded side within the minimum length.
    const placed = place({ min: { x: -1, y: 0, z: 1 }, max: { x: 1, y: 2.6, z: 2 } });
    expect(placed).toMatchObject({ pitch: exploreLiftPitches[2], turn: 0 });
    expect(placed.length).toBeCloseTo(3.4);
  });

  it("keeps the heading on a shortened arm while it leaves half the minimum", () => {
    const placed = place({ min: { x: -10, y: 0, z: 0.5 }, max: { x: 10, y: 10, z: 1.5 } });
    expect(placed).toMatchObject({ pitch: exploreLiftPitches.at(-1), turn: 0 });
    expect(placed.length).toBeGreaterThan(0.9);
    expect(placed.length).toBeLessThan(1.8);
  });

  it("turns only when a wall boxes the player in at every tilt", () => {
    const placed = place({ min: { x: -10, y: 0, z: 0.2 }, max: { x: 10, y: 10, z: 1 } });
    // Along the wall the arm stays in its padding, so the camera turns away from it.
    expect(placed.turn).toBeCloseTo(Math.PI);
    expect(placed.length).toBeGreaterThanOrEqual(1.8);
  });
});
