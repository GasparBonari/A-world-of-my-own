import type { PixelSize } from "./pixelMath";

type QualityTierSettings = {
  /** Buffer area the full-size pixel scale is fitted to (see pixelMath). */
  targetArea: number;
  /** Half-size pixels spend the same device pixels on twice the detail (D30). */
  pixelSize: PixelSize;
  /** Emissive glow pass, using flags from the normal-light attachment. */
  glow: boolean;
  exploreFogFar: number;
  scatterDensity: number;
  /** Raindrop sprites around the player in a downpour (10.4). Low skips rain. */
  rainDrops: number;
};

export const qualityTiers = {
  low: { targetArea: 480 * 270, pixelSize: "full", glow: false, exploreFogFar: 60, scatterDensity: 0.4, rainDrops: 0 },
  medium: { targetArea: 640 * 360, pixelSize: "half", glow: true, exploreFogFar: 90, scatterDensity: 1, rainDrops: 240 },
  high: { targetArea: 640 * 360, pixelSize: "half", glow: true, exploreFogFar: 120, scatterDensity: 1, rainDrops: 320 },
} as const satisfies Record<string, QualityTierSettings>;

export type QualityTier = keyof typeof qualityTiers;

/**
 * Where Auto starts: Low on touch devices, High elsewhere (D93). A desktop that misses 55 FPS steps down to Medium
 * after its first sample. Starting there instead would keep 60 Hz screens on Medium for good, since the browser caps
 * them below the 75 FPS step up.
 */
export function initialAutoQuality(coarsePointer: boolean): QualityTier {
  return coarsePointer ? "low" : "high";
}

export function nextAutoQuality(tier: QualityTier, fps: number, ceiling: QualityTier): QualityTier {
  if (tier === "high" && fps < 55) return "medium";
  if (tier === "medium" && fps < 52) return "low";
  if (tier === "low" && ceiling !== "low" && fps >= 57) return "medium";
  if (tier === "medium" && ceiling === "high" && fps >= 75) return "high";
  return tier;
}

export function isQualityTier(value: string | null): value is QualityTier {
  return value !== null && Object.hasOwn(qualityTiers, value);
}
