import palette from "../../../art/palette/palette.json";
import type { Swatch } from "../../../art/lib/mw/swatches";

export const exploreFogNear = 24;
export const islandExploreFar = 480;

export type TimeOfDayPreset = {
  sunDir: readonly [x: number, y: number, z: number];
  sunColor: string;
  sunIntensity: number;
  ambientSky: string;
  ambientGround: string;
  ambientIntensity: number;
  shadowTint: Swatch;
  fogColor: Swatch;
  sky: {
    bands: readonly [horizon: Swatch, rose: Swatch, mauve: Swatch, zenith: Swatch];
    distantSea: Swatch;
  };
  lut: "identity" | "goldenHour";
  emissiveBoost: number;
  /** Additive glow around emissive pixels (0 = none). */
  glow: number;
  /** Post-LUT saturation multiplier. */
  saturation: number;
  /** Post-LUT multiply toward the warm `emissive_3` swatch, 0–1. */
  warmth: number;
};

export const goldenHour: TimeOfDayPreset = {
  sunDir: [-1, 0.65, 1],
  sunColor: palette.emissive[3],
  sunIntensity: 1.5,
  ambientSky: palette.paper[2],
  ambientGround: palette.rock[2],
  ambientIntensity: 0.55,
  shadowTint: "shadow_0",
  fogColor: "paper_2",
  sky: {
    bands: ["sky_3", "sky_2", "sky_1", "sky_0"],
    distantSea: "cloth_2",
  },
  lut: "goldenHour",
  emissiveBoost: 1,
  glow: 2.5,
  saturation: 1.12,
  warmth: 0.12,
};
