import { describe, expect, it } from "vitest";
import { shortestYawDelta, yawForView } from "./cameraPresets";

describe("diorama views", () => {
  it.each([[0, 45], [1, 135], [2, 225], [3, 315]])("sets view %i to %i degrees", (view, degrees) => {
    expect(yawForView(view) * 180 / Math.PI).toBeCloseTo(degrees);
  });

  it("uses a single quarter turn in both directions across the wrap", () => {
    expect(shortestYawDelta(yawForView(3), yawForView(0))).toBeCloseTo(Math.PI / 2);
    expect(shortestYawDelta(yawForView(0), yawForView(3))).toBeCloseTo(-Math.PI / 2);
  });
});
