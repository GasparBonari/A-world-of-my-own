import { describe, expect, it } from "vitest";
import {
  changeTime, rainBottom, rainStep, rainTile, rainTop, registeredWeather, registerWeather, sampleRain, spellTime,
  spellWeather, weatherAt,
} from "./weather";

describe("weather cycle", () => {
  it("starts every visit clear", () => {
    for (const seed of [1, 42, 9001, 123456]) {
      for (let seconds = 0; seconds < spellTime - changeTime; seconds += 10) {
        expect(weatherAt(seconds, seed)).toEqual({ overcast: 0, rain: 0 });
      }
    }
  });

  it("is the same for the same seed and time, and differs between seeds", () => {
    expect(weatherAt(5000, 7)).toEqual(weatherAt(5000, 7));
    const spells = (seed: number) => Array.from({ length: 40 }, (_, spell) => spellWeather(seed, spell)).join();
    expect(spells(7)).not.toBe(spells(8));
  });

  it("is clear most of the time, sometimes overcast and sometimes raining", () => {
    const counts = { clear: 0, overcast: 0, rain: 0 };
    for (let spell = 1; spell <= 3000; spell++) counts[spellWeather(31, spell)]++;
    expect(counts.clear / 3000).toBeGreaterThan(0.6);
    expect(counts.overcast).toBeGreaterThan(300);
    expect(counts.rain).toBeGreaterThan(300);
  });

  it("never rains harder than it is grey, and changes slowly", () => {
    let previous = weatherAt(0, 5);
    for (let seconds = 1; seconds < 40 * spellTime; seconds++) {
      const weather = weatherAt(seconds, 5);
      expect(weather.rain).toBeLessThanOrEqual(weather.overcast);
      // The eased blend's steepest step is 1.5 / changeTime per second.
      expect(Math.abs(weather.overcast - previous.overcast)).toBeLessThanOrEqual(1.5 / changeTime + 1e-9);
      expect(Math.abs(weather.rain - previous.rain)).toBeLessThanOrEqual(1.5 / changeTime + 1e-9);
      previous = weather;
    }
  });

  it("forgets the weather when its scene unregisters", () => {
    const weather = { overcast: 0.5, rain: 0 };
    const unregister = registerWeather(weather);
    expect(registeredWeather()).toBe(weather);
    unregister();
    expect(registeredWeather()).toBeNull();
  });
});

describe("rain", () => {
  const drops = (frame: number, rain: number, x = 0, z = 0) =>
    Array.from({ length: 400 }, (_, index) => sampleRain(frame, index, rain, x, 5, z));

  it("falls in about the rain's share of drops, none when dry", () => {
    expect(drops(30, 0).every((drop) => drop === null)).toBe(true);
    const falling = drops(30, 0.5).filter(Boolean).length;
    expect(falling).toBeGreaterThan(140);
    expect(falling).toBeLessThan(260);
    expect(drops(30, 1).every(Boolean)).toBe(true);
  });

  it("stays in the column around the player", () => {
    for (const drop of drops(77, 1, 130.4, -52.9)) {
      expect(drop).not.toBeNull();
      if (!drop) continue;
      expect(Math.abs(drop.x - 130.4)).toBeLessThanOrEqual(rainTile / 2);
      expect(Math.abs(drop.z + 52.9)).toBeLessThanOrEqual(rainTile / 2);
      expect(drop.y).toBeLessThanOrEqual(5 + rainTop);
      expect(drop.y).toBeGreaterThan(5 - rainBottom);
    }
  });

  it("is anchored to the world, and falls a step a frame", () => {
    let falling = 0;
    for (let index = 0; index < 200; index++) {
      const still = sampleRain(12, index, 1, 0, 0, 0);
      const walked = sampleRain(12, index, 1, 2, 0, 1);
      const next = sampleRain(13, index, 1, 0, 0, 0);
      if (!still || !walked || !next) throw new Error("Every drop falls in a downpour");
      // Walking only wraps a drop across the column's edge.
      expect(Math.abs(walked.x - still.x) % rainTile).toBeCloseTo(0);
      expect(Math.abs(walked.z - still.z) % rainTile).toBeCloseTo(0);
      if (next.x !== still.x) continue;
      falling++;
      expect(still.y - next.y).toBeCloseTo(rainStep);
    }
    // A fall lasts about eleven frames, so most drops are mid-fall.
    expect(falling).toBeGreaterThan(150);
  });
});
