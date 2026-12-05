import { expect, it } from "vitest";
import { projectTravelPin } from "./travelMap";

it("projects coordinates to the Natural Earth map, north up", () => {
  expect(projectTravelPin({ latitude: 0, longitude: 0 })).toEqual({ x: 180, y: 90 });
  expect(projectTravelPin({ latitude: 90, longitude: -180 })).toEqual({ x: 0, y: 0 });
  expect(projectTravelPin({ latitude: -90, longitude: 180 })).toEqual({ x: 360, y: 180 });
  expect(projectTravelPin({ latitude: -33.5, longitude: 151.25 })).toEqual({ x: 331.25, y: 123.5 });
});
