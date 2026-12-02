export const bufferTargetAreas = {
  low: 480 * 270,
  medium: 640 * 360,
  high: 640 * 360,
} as const;

export type QualityTier = keyof typeof bufferTargetAreas;

export function isQualityTier(value: string | null): value is QualityTier {
  return value !== null && Object.hasOwn(bufferTargetAreas, value);
}
