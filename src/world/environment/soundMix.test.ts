import { describe, expect, it } from "vitest";
import { ambienceLevels, waveSwell, windGust } from "./soundMix";

describe("ambienceLevels", () => {
  it("hears the sea on the shore and the wind up the mountain", () => {
    const shore = ambienceLevels(1);
    const summit = ambienceLevels(70);
    expect(shore.waves).toBe(1);
    expect(summit.waves).toBeCloseTo(0.15);
    expect(summit.wind).toBe(1);
    expect(shore.wind).toBeCloseTo(0.2);
  });
});

describe("swell and gusts", () => {
  it("stay between silence and full", () => {
    for (let time = 0; time < 120; time += 0.37) {
      expect(waveSwell(time)).toBeGreaterThanOrEqual(0);
      expect(waveSwell(time)).toBeLessThanOrEqual(1);
      expect(windGust(time)).toBeGreaterThanOrEqual(0);
      expect(windGust(time)).toBeLessThanOrEqual(1);
    }
    expect(waveSwell(0)).toBe(0);
  });
});
