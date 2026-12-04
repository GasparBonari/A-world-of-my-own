import { expect, it } from "vitest";
import { yawForView } from "../engine/cameraPresets";
import { cameraFacingWalls } from "./cabinCutaway";

it("cuts the two walls on the camera side in every dimetric view", () => {
  expect([0, 1, 2, 3].map((view) => cameraFacingWalls(yawForView(view)))).toEqual([
    ["px", "pz"], ["px", "nz"], ["nx", "nz"], ["nx", "pz"],
  ]);
});

it("swaps one wall as the camera passes a cardinal axis in either direction", () => {
  expect(cameraFacingWalls(-0.01)).toEqual(["nx", "pz"]);
  expect(cameraFacingWalls(0.01)).toEqual(["px", "pz"]);
  expect(cameraFacingWalls(2 * Math.PI - 0.01)).toEqual(["nx", "pz"]);
});
