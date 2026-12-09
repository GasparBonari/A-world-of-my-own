import { expect, it } from "vitest";
import { migrateSettings, useSettingsStore } from "./settingsStore";

it("starts new visitors in the Explore camera", () => {
  expect(useSettingsStore.getInitialState().preferredCamera).toBe("explore");
});

it("moves settings saved before Explore became the default to Explore once, keeping the rest", () => {
  const saved = { reducedMotion: "on", quality: "low", lite: false, preferredCamera: "diorama", controlsSeen: true };
  expect(migrateSettings(saved, 0)).toEqual({ ...saved, preferredCamera: "explore" });
  // A later choice of the diorama is kept.
  expect(migrateSettings(saved, 1)).toEqual(saved);
});
