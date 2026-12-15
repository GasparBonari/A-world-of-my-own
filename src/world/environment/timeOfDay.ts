import palette from "../../../art/palette/palette.json";
import type { Swatch } from "../../../art/lib/mw/swatches";

export const exploreFogNear = 24;
export const islandExploreFar = 480;

type Ramp = readonly [Swatch, Swatch, Swatch, Swatch];

export type TimeOfDayPreset = {
  label: string;
  /** Toward the sun (the moon at night). */
  sunDir: readonly [x: number, y: number, z: number];
  sunColor: string;
  sunIntensity: number;
  ambientSky: string;
  ambientGround: string;
  ambientIntensity: number;
  shadowTint: Swatch;
  /** The toon ramp's brightest light lifts toward this swatch. */
  glint: Swatch;
  fogColor: Swatch;
  sky: {
    bands: readonly [horizon: Swatch, low: Swatch, high: Swatch, zenith: Swatch];
    distantSea: Swatch;
    /** Replaces the cloud banks' `cloud_0`–`cloud_3`, from undersides to lit tops. */
    clouds: Ramp;
  };
  lut: "identity" | "goldenHour";
  emissiveBoost: number;
  /** Additive glow around emissive pixels (0 = none). */
  glow: number;
  /** Post-LUT saturation multiplier. */
  saturation: number;
  /** Post-LUT multiply toward the hue of `tint`, 0–1. */
  tint: Swatch;
  tintAmount: number;
  /**
   * Night: before glow, every pixel but emissive ones is desaturated, shifted toward the swatch's hue and scaled by
   * `exposure`, so lights keep their colour.
   */
  darken?: { swatch: Swatch; hue: number; exposure: number; saturation: number };
  /** Night lighting (10.3): how far lamp light and its ground pools restore warm colour under `darken`, 0–1. */
  lamps: number;
  /** Stars on the Explore sky. */
  stars: boolean;
  /** Fireflies come out only at night. */
  fireflies: boolean;
};

export const goldenHour: TimeOfDayPreset = {
  label: "Golden hour",
  sunDir: [-1, 0.65, 1],
  sunColor: palette.emissive[3],
  sunIntensity: 1.5,
  ambientSky: palette.paper[2],
  ambientGround: palette.rock[2],
  ambientIntensity: 0.55,
  shadowTint: "shadow_0",
  glint: "emissive_3",
  fogColor: "paper_2",
  sky: {
    bands: ["sky_3", "sky_2", "sky_1", "sky_0"],
    distantSea: "cloth_2",
    clouds: ["cloud_0", "cloud_1", "cloud_2", "cloud_3"],
  },
  lut: "goldenHour",
  emissiveBoost: 1,
  glow: 2.5,
  saturation: 1.12,
  tint: "emissive_3",
  tintAmount: 0.12,
  lamps: 0,
  stars: false,
  fireflies: false,
};

export const morning: TimeOfDayPreset = {
  label: "Morning",
  // From the east-south-east at about 40°. A lower eastern sun's shadow pass sweeps the eastern forest and the
  // Low overview passes 200k triangles.
  sunDir: [1, 1, 0.6],
  sunColor: palette.sand[3],
  sunIntensity: 1.4,
  ambientSky: palette.cloth[3],
  ambientGround: palette.sand[1],
  ambientIntensity: 0.6,
  shadowTint: "shadow_0",
  glint: "sand_3",
  fogColor: "snow_3",
  sky: {
    bands: ["sand_3", "snow_2", "snow_1", "cloth_3"],
    distantSea: "cloth_2",
    clouds: ["snow_1", "snow_2", "snow_3", "sand_3"],
  },
  lut: "identity",
  emissiveBoost: 1,
  glow: 1.5,
  saturation: 1.05,
  tint: "snow_2",
  tintAmount: 0.06,
  lamps: 0,
  stars: false,
  fireflies: false,
};

export const day: TimeOfDayPreset = {
  label: "Day",
  // High from the south, so shadows fall short and north.
  sunDir: [0.3, 1.5, 0.8],
  sunColor: palette.paper[3],
  sunIntensity: 1.5,
  ambientSky: palette.azure[3],
  ambientGround: palette.grass[2],
  ambientIntensity: 0.65,
  shadowTint: "cloth_1",
  glint: "paper_3",
  fogColor: "azure_3",
  sky: {
    bands: ["azure_3", "azure_2", "azure_1", "azure_0"],
    distantSea: "water_1",
    clouds: ["azure_2", "azure_3", "paper_3", "foam_3"],
  },
  lut: "identity",
  emissiveBoost: 1,
  glow: 1,
  saturation: 1.04,
  tint: "paper_3",
  tintAmount: 0,
  lamps: 0,
  stars: false,
  fireflies: false,
};

export const night: TimeOfDayPreset = {
  label: "Night",
  // A high moon from the south-east keeps lit and shaded faces apart.
  sunDir: [0.6, 1.1, 0.9],
  sunColor: palette.cloth[3],
  sunIntensity: 1.3,
  ambientSky: palette.night[3],
  ambientGround: palette.night[1],
  ambientIntensity: 0.5,
  shadowTint: "night_1",
  glint: "azure_3",
  fogColor: "night_2",
  sky: {
    bands: ["night_3", "night_2", "night_1", "night_0"],
    distantSea: "night_1",
    clouds: ["night_0", "night_1", "night_2", "night_3"],
  },
  lut: "identity",
  emissiveBoost: 1,
  glow: 3.5,
  saturation: 1,
  tint: "azure_1",
  tintAmount: 0,
  darken: { swatch: "night_3", hue: 0.9, exposure: 0.45, saturation: 0.45 },
  lamps: 1,
  stars: true,
  fireflies: true,
};

export const timeOfDayPresets = { morning, day, goldenHour, night } as const;
export type TimeOfDayName = keyof typeof timeOfDayPresets;

export function isTimeOfDayName(value: unknown): value is TimeOfDayName {
  return typeof value === "string" && Object.hasOwn(timeOfDayPresets, value);
}
