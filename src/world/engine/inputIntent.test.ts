import { describe, expect, it } from "vitest";
import { yawForView } from "./cameraPresets";
import { mergeInput } from "./inputIntent";

const idle = {
  keys: new Set<string>(),
  interact: false,
  cancel: false,
  touchMove: { x: 0, y: 0 },
  touchRun: false,
  touchInteract: false,
};
const north = { x: 0, z: -1 };

describe("mergeInput", () => {
  it("counts alternate bindings once and normalizes a diagonal", () => {
    const keys = new Set(["w", "arrowup", "d"]);
    const { move } = mergeInput({ ...idle, keys }, north);
    expect(move.x).toBeCloseTo(Math.SQRT1_2);
    expect(move.z).toBeCloseTo(-Math.SQRT1_2);
    expect(Math.hypot(move.x, move.z)).toBeCloseTo(1);
  });

  it("combines the sources and keeps analog movement below full speed", () => {
    const keys = new Set(["a", "d", "w", "arrowdown"]);
    const touchMove = { x: 0.3, y: -0.5 };
    expect(mergeInput({ ...idle, keys, touchMove }, north).move).toEqual({ x: 0.3, z: 0.5 });
    expect(mergeInput({ ...idle, keys: new Set(["a"]), touchMove: { x: 1, y: 0 } }, north).move.x).toBe(0);
  });

  it("caps combined keyboard and touch movement at unit speed", () => {
    const keys = new Set(["arrowleft"]);
    const touchMove = { x: -0.5, y: 0.5 };
    const { move } = mergeInput({ ...idle, keys, touchMove }, north);
    expect(Math.hypot(move.x, move.z)).toBeCloseTo(1);
    expect(move.x).toBeCloseTo(3 * move.z);
  });

  it.each([
    [0, -1, -1, 1, -1],
    [1, -1, 1, -1, -1],
    [2, 1, 1, -1, 1],
    [3, 1, -1, 1, 1],
  ])("aligns keyboard and touch axes to diorama view %i", (view, x, z, rightX, rightZ) => {
    const yaw = yawForView(view);
    const cameraForward = { x: -0.2 * Math.sin(yaw), z: -0.2 * Math.cos(yaw) };
    const { move: up } = mergeInput({ ...idle, keys: new Set(["arrowup"]) }, cameraForward);
    const { move: right } = mergeInput({ ...idle, touchMove: { x: 1, y: 0 } }, cameraForward);
    expect(up.x).toBeCloseTo(x * Math.SQRT1_2);
    expect(up.z).toBeCloseTo(z * Math.SQRT1_2);
    expect(right.x).toBeCloseTo(rightX * Math.SQRT1_2);
    expect(right.z).toBeCloseTo(rightZ * Math.SQRT1_2);
  });

  it("uses north as forward if the camera has no horizontal heading", () => {
    const { move } = mergeInput({ ...idle, keys: new Set(["w"]) }, { x: 0, z: 0 });
    expect(move).toEqual({ x: 0, z: -1 });
  });

  it("merges run and interact across sources and preserves cancel separately", () => {
    expect(mergeInput(idle, north)).toMatchObject({ run: false, interact: false, cancel: false });
    expect(mergeInput({ ...idle, keys: new Set(["shift"]), touchInteract: true }, north))
      .toMatchObject({ run: true, interact: true, cancel: false });
    expect(mergeInput({ ...idle, touchRun: true, interact: true, cancel: true }, north))
      .toMatchObject({ run: true, interact: true, cancel: true });
  });
});
