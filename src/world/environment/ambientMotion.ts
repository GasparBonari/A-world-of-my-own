const spriteFps = 10;

export const smokePuffs = 5;
/** Spray puffs and mist veils per waterfall. */
export const sprayPuffs = 6;
export const mistVeils = 2;

export function advanceAmbience(time: number, delta: number, reduced: boolean) {
  return reduced ? time : time + Math.min(delta, 0.05);
}

export function ambientFrame(time: number) {
  return Math.floor(time * spriteFps);
}

export function sampleSmoke(frame: number, index: number) {
  const age = (frame / 46 + index / smokePuffs + 0.08) % 1;
  return {
    x: 1.8 * age * age + 0.18 * age * Math.sin(index * 2.4),
    y: 0.12 + 3.15 * age,
    z: -0.85 * age * age,
    size: 0.48 + 1.28 * age,
    opacity: Math.min(age * 20, 1) * (1 - age ** 2),
  };
}

export function sampleButterfly(frame: number, index: number) {
  const phase = frame * 0.16 + index * 2.4;
  return {
    x: 0.68 * Math.sin(phase),
    y: 0.21 * Math.sin(phase * 2),
    z: 0.42 * Math.cos(phase),
    wings: [0.7, 1, 0.66, 0.29][(frame + index) % 4],
  };
}

/**
 * Spray rising from a plunge pool in local coordinates: `along` runs
 * downstream from the fall's foot, `across` to its side, `y` up from the pool.
 * The last puffs are slow mist veils hanging over the lower fall.
 */
export function sampleSpray(frame: number, index: number, drop: number) {
  if (index >= sprayPuffs) {
    const veil = index - sprayPuffs;
    const age = (frame / 64 + veil / mistVeils) % 1;
    return {
      along: -0.4 + 0.5 * age,
      across: (veil ? 0.7 : -0.7) * (0.6 + 0.4 * age),
      y: drop * (0.12 + 0.3 * age),
      size: 1.7 + 0.9 * age,
      opacity: 0.55 * Math.sin(Math.PI * age),
    };
  }
  const age = (frame / 17 + index / sprayPuffs + 0.05) % 1;
  return {
    along: -0.3 + 1.7 * age,
    across: 0.95 * Math.sin(index * 2.4) * (0.3 + age),
    y: 0.15 + 2.3 * age - 1.1 * age * age,
    size: 0.45 + 1.05 * age,
    opacity: Math.min(age * 12, 1) * (1 - age) ** 1.5,
  };
}
