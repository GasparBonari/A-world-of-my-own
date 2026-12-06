const spriteFps = 10;

export const smokePuffs = 5;
/** Spray puffs and mist veils per waterfall. */
export const sprayPuffs = 6;
export const mistVeils = 2;
/** Flame tongues and smoke puffs over the campfire. */
export const flameTongues = 3;
export const campfirePuffs = 4;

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

const tongues = [
  { x: 0, z: 0, width: 0.95, height: 1.3 },
  { x: 0.24, z: 0.12, width: 0.62, height: 0.86 },
  { x: -0.22, z: -0.1, width: 0.56, height: 0.8 },
] as const;
const flicker = [1, 0.9, 1.08, 0.95, 1.04, 0.88];

/** A flame tongue over the fire, stepping through six shapes. `y` is the billboard centre above the fire's base. */
export function sampleFlame(frame: number, index: number) {
  const { x, z, width, height } = tongues[index % tongues.length];
  const shape = (frame + index * 2) % flicker.length;
  const tall = height * flicker[shape];
  return { x, y: tall / 2, z, width, height: tall, shape };
}

/** Thinner, lower smoke than the chimney's, starting above the flames. */
export function sampleCampfireSmoke(frame: number, index: number) {
  const puff = sampleSmoke(frame + 23, index * smokePuffs / campfirePuffs);
  return { ...puff, y: 0.85 + puff.y * 0.8, size: puff.size * 0.75, opacity: puff.opacity * 0.85 };
}

/** Quads in the lighthouse beam: two opposite beams, each a flat and an upright quad so it reads from any angle. */
export const beamQuads = 4;
export const beamLength = 15;
const beamSteps = 24;
// Half a second per 15° step: a full turn every 12 seconds.
const framesPerBeamStep = 5;

/** The beam's heading as stepped yaw about the lamp, so it stays pixel-stable between steps. */
export function sampleBeam(frame: number, index: number) {
  const step = Math.floor(frame / framesPerBeamStep) % beamSteps;
  const yaw = (step / beamSteps + Math.floor(index / 2) / 2) * Math.PI * 2;
  return { yaw, upright: index % 2 === 1 };
}
