import { describe, expect, it } from "vitest";
import {
  ambienceLevels, birdPhrase, campfireLevel, chorusLevels, fillCrackle, fillCrickets, seededRandom, waveSwell, windGust,
} from "./soundMix";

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

describe("the island's chorus (10.7)", () => {
  it("sings with birds by day and crickets at night, inland", () => {
    const morning = chorusLevels("morning", 10, 0);
    const night = chorusLevels("night", 10, 0);
    expect(morning.birds).toBe(1);
    expect(morning.crickets).toBe(0);
    expect(night.birds).toBe(0);
    expect(night.crickets).toBe(1);
    const dusk = chorusLevels("goldenHour", 10, 0);
    expect(dusk.birds).toBeGreaterThan(0);
    expect(dusk.crickets).toBeGreaterThan(0);
  });

  it("goes quiet on the shore, the summit and in rain", () => {
    expect(chorusLevels("morning", 0.5, 0).birds).toBe(0);
    expect(chorusLevels("morning", 55, 0).birds).toBe(0);
    expect(chorusLevels("night", 35, 0).crickets).toBe(0);
    expect(chorusLevels("morning", 10, 1).birds).toBeCloseTo(0.2);
  });

  it("crackles near the campfire only", () => {
    expect(campfireLevel(1)).toBe(1);
    expect(campfireLevel(8)).toBeGreaterThan(campfireLevel(12));
    expect(campfireLevel(16)).toBe(0);
  });

  it("phrases bird song in the birds' range, one note after another", () => {
    const random = seededRandom(7);
    for (let phrase = 0; phrase < 50; phrase++) {
      const notes = birdPhrase(random);
      expect(notes.length).toBeGreaterThan(1);
      notes.forEach(({ at, duration, from, to, gain }, index) => {
        expect(Math.min(from, to)).toBeGreaterThan(2500);
        expect(Math.max(from, to)).toBeLessThan(6000);
        expect(gain).toBeGreaterThan(0);
        if (index > 0) expect(at).toBeGreaterThanOrEqual(notes[index - 1].at + notes[index - 1].duration);
        expect(at + duration).toBeLessThan(1);
      });
    }
  });

  it("fills a cricket chorus that loops without a click and rests between chirps", () => {
    const rate = 8000;
    const data = fillCrickets(new Float32Array(rate * 3), rate, seededRandom(3));
    expect(Math.max(...data.map(Math.abs))).toBeLessThanOrEqual(1);
    // The sample after the last is the first: the loop continues the same waveform.
    const step = Math.max(...data.slice(1).map((value, index) => Math.abs(value - data[index])));
    expect(Math.abs(data[0] - data[data.length - 1])).toBeLessThanOrEqual(step);
    expect(data.filter((value) => value === 0).length / data.length).toBeGreaterThan(0.3);
  });

  it("fills a bounded crackle of separate pops", () => {
    const rate = 8000;
    const data = fillCrackle(new Float32Array(rate * 2), rate, seededRandom(5));
    expect(Math.max(...data.map(Math.abs))).toBeLessThanOrEqual(1);
    expect(Math.max(...data.map(Math.abs))).toBeGreaterThan(0.2);
    expect(data.filter((value) => Math.abs(value) < 0.01).length / data.length).toBeGreaterThan(0.3);
  });
});
