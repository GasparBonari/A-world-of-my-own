import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, it } from "vitest";
import { visitedCountries } from "../../content/travel";
import { countryName, countryNames, worldMapSrc } from "./travelMap";

const mapIds = new Set(
  [...readFileSync(join(process.cwd(), "public", worldMapSrc), "utf8").matchAll(/ id="([A-Z]{2})"/g)].map(([, id]) => id),
);

it("draws every visited country on the map", () => {
  expect(mapIds.size).toBeGreaterThan(200);
  for (const code of visitedCountries) expect(mapIds.has(code), code).toBe(true);
});

it("names countries in English, sorted for the list", () => {
  expect(countryName("XK")).toBe("Kosovo");
  expect(countryName("HK")).toBe("Hong Kong");
  expect(countryNames(["PT", "AR", "JP"])).toEqual(["Argentina", "Japan", "Portugal"]);
});
