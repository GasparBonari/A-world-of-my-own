import { describe, expect, it } from "vitest";
import { placeMarker } from "./markerEdge";

const centre = { x: 500, y: 300 };
const bounds = { left: 100, top: 150, right: 900, bottom: 550 };

describe("placeMarker", () => {
  it("leaves a point inside the bounds where it is", () => {
    expect(placeMarker(320, 200, false, centre, bounds)).toMatchObject({ x: 320, y: 200, inside: true });
  });

  it("clamps along the ray from the centre to the nearest edge", () => {
    const right = placeMarker(1500, 300, false, centre, bounds);
    expect(right).toMatchObject({ x: 900, y: 300, inside: false });
    expect(right.angle).toBeCloseTo(0);

    const corner = placeMarker(500 + 800, 300 - 800, false, centre, bounds);
    // The top edge (150 px above the centre) is reached before the right edge (400 px across).
    expect(corner.x).toBeCloseTo(650);
    expect(corner.y).toBeCloseTo(150);
    expect(corner.angle).toBeCloseTo(-Math.PI / 4);
  });

  it("works with bounds that aren't centred on the view", () => {
    const placed = placeMarker(500, 900, false, centre, { ...bounds, bottom: 400 });
    expect(placed).toMatchObject({ x: 500, y: 400, inside: false });
    expect(placed.angle).toBeCloseTo(Math.PI / 2);
  });

  it("puts a point behind the camera on the bottom edge, mirrored sideways, pointing down", () => {
    const placed = placeMarker(600, 200, true, centre, bounds);
    expect(placed).toMatchObject({ x: 400, y: 550, inside: false });
    expect(Math.sin(placed.angle)).toBeGreaterThan(0.9);

    expect(placeMarker(500, 300, true, centre, bounds)).toMatchObject({ x: 500, y: 550, angle: Math.PI / 2 });
    expect(placeMarker(-4000, 300, true, centre, bounds)).toMatchObject({ x: 900, y: 550 });
  });

  it("never leaves the bounds, even for a point at the centre", () => {
    expect(placeMarker(500, 300, false, centre, bounds)).toMatchObject({ x: 500, y: 300, inside: true });
  });
});
