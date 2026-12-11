import { describe, expect, it } from "vitest";
import { generateCourse, sampleCourse, snowboardTargetSpeed } from "./course";

const seeds = Array.from({ length: 256 }, (_, index) => Math.imul(index - 128, 0x9e3779b1));

describe("snowboard course", () => {
  it("reproduces the terrain and placements for a 32-bit seed", () => {
    const course = generateCourse(-1);
    expect(generateCourse(-1)).toEqual(course);
    expect(generateCourse(0xffffffff)).toEqual(course);
    expect(generateCourse(1).centerXs).not.toEqual(course.centerXs);
    expect(generateCourse(1).features).not.toEqual(course.features);
  });

  it("winds downhill between banks for 45–90 seconds at the target speed", () => {
    for (const seed of seeds) {
      const course = generateCourse(seed);
      expect(Math.max(...course.centerXs)).toBeGreaterThan(0);
      expect(Math.min(...course.centerXs)).toBeLessThan(0);
      expect(course.length / snowboardTargetSpeed).toBeGreaterThanOrEqual(45);
      expect(course.length / snowboardTargetSpeed).toBeLessThanOrEqual(90);

      let previous = sampleCourse(course, 0);
      let length = 0;
      let shallowestDrop = Infinity;
      for (let distance = 1; distance <= course.length; distance++) {
        const point = sampleCourse(course, distance);
        shallowestDrop = Math.min(shallowestDrop, previous.y - point.y);
        length += Math.hypot(point.x - previous.x, point.y - previous.y, point.z - previous.z);
        previous = point;
      }
      expect(shallowestDrop, `seed ${seed}`).toBeGreaterThan(0);
      expect(length / snowboardTargetSpeed).toBeGreaterThanOrEqual(45);
      expect(length / snowboardTargetSpeed).toBeLessThanOrEqual(90);

      for (const distance of [0, course.length / 2, course.length]) {
        const center = sampleCourse(course, distance);
        for (const side of [-1, 1]) {
          expect(sampleCourse(course, distance, side * course.lineRadius).y).toBe(center.y);
          expect(sampleCourse(course, distance, side * course.halfWidth).y).toBeGreaterThan(center.y);
        }
      }
    }
  });

  it("keeps every footprint clear of the continuous riding line, other props and the ends", () => {
    for (const seed of seeds) {
      const course = generateCourse(seed);
      const { centerXs, features, halfWidth, length, lineRadius } = course;
      const span = length / (centerXs.length - 1);
      const largestBend = Math.max(...centerXs.slice(1).map((x, i) => Math.abs(x - centerXs[i])));
      // Smoothstep's maximum derivative is 1.5. This factor converts a lateral gap
      // into a lower bound on planar distance to the center line or either edge.
      const curveFactor = Math.hypot(1, 1.5 * largestBend / span);

      const outside = features.find(({ distance, radius, x }) => {
        const offset = Math.abs(x - sampleCourse(course, distance).x);
        const clearance = Math.min(
          offset / curveFactor - lineRadius,
          (halfWidth - offset) / curveFactor,
          distance - lineRadius,
          length - distance - lineRadius,
        );
        return clearance <= radius;
      });
      expect(outside, `footprint outside usable area, seed ${seed}`).toBeUndefined();

      const overlap = features.find(({ x, z, radius }, index) =>
        features.slice(index + 1).some((other) =>
          Math.hypot(x - other.x, z - other.z) <= radius + other.radius,
        ),
      );
      expect(overlap, `overlapping footprints, seed ${seed}`).toBeUndefined();
    }
  });

  it("places both kicker sizes, pines, rocks, pickups, flags and alternating gates on every run", () => {
    for (const seed of seeds) {
      const course = generateCourse(seed);
      const variants = new Set(course.features.map(({ variant }) => variant));
      for (const variant of ["kicker", "kicker_big", "tree_pine", "pickup", "course_flag"] as const) {
        expect(variants.has(variant), `seed ${seed}, ${variant}`).toBe(true);
      }
      expect(course.features.some(({ kind }) => kind === "rock")).toBe(true);
      const gates = course.features.filter(({ kind }) => kind === "gate");
      expect(gates.length).toBeGreaterThan(2);
      const first = gates[0];
      const firstSide = Math.sign(first.x - sampleCourse(course, first.distance).x);
      for (const [index, gate] of gates.entries()) {
        const red = index % 2 === 0;
        expect(gate.variant).toBe(red ? "slalom_gate_red" : "slalom_gate_blue");
        const offset = gate.x - sampleCourse(course, gate.distance).x;
        expect(Math.sign(offset)).toBe(firstSide * (red ? 1 : -1));
      }
    }
  });
});
