import palette from "../../../art/palette/palette.json";
import type { Swatch } from "../../../art/lib/mw/swatches";

export type TimeOfDayPreset = {
  sunDir: readonly [x: number, y: number, z: number];
  sunColor: string;
  sunIntensity: number;
  ambientSky: string;
  ambientGround: string;
  ambientIntensity: number;
  shadowTint: Swatch;
  fogColor: Swatch;
  lut: "identity" | "goldenHour";
  emissiveBoost: number;
};

export const goldenHour: TimeOfDayPreset = {
  sunDir: [-1, 0.65, 1],
  sunColor: palette.emissive[3],
  sunIntensity: 1.5,
  ambientSky: palette.paper[2],
  ambientGround: palette.rock[2],
  ambientIntensity: 0.42,
  shadowTint: "shadow_0",
  fogColor: "paper_2",
  lut: "goldenHour",
  emissiveBoost: 1,
};
