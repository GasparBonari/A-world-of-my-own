import { expect, it } from "vitest";
import { migrateSettings, timeOfDayAt, useSettingsStore } from "./settingsStore";

it("starts new visitors in the Explore camera", () => {
  expect(useSettingsStore.getInitialState().preferredCamera).toBe("explore");
});

it("moves settings saved before Explore became the default to Explore once, keeping the rest", () => {
  const saved = { reducedMotion: "on", quality: "low", lite: false, preferredCamera: "diorama", controlsSeen: true };
  expect(migrateSettings(saved, 0)).toEqual({ ...saved, preferredCamera: "explore" });
  // A later choice of the diorama is kept.
  expect(migrateSettings(saved, 1)).toEqual(saved);
});

it("starts new visitors at golden hour", () => {
  expect(useSettingsStore.getInitialState().timeOfDay).toBe("goldenHour");
});

it("picks the local clock's preset from the hour", () => {
  const byHour = Array.from({ length: 24 }, (_, hour) => timeOfDayAt(hour));
  expect(byHour.slice(0, 6)).toEqual(Array(6).fill("night"));
  expect(byHour.slice(6, 10)).toEqual(Array(4).fill("morning"));
  expect(byHour.slice(10, 17)).toEqual(Array(7).fill("day"));
  expect(byHour.slice(17, 20)).toEqual(Array(3).fill("goldenHour"));
  expect(byHour.slice(20)).toEqual(Array(4).fill("night"));
});
