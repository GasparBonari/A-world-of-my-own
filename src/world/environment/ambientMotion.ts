export const spriteFps = 10;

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

/** Wisps streaming off the summit, and flakes falling around the top station. */
export const spindriftWisps = 8;
export const flurryFlakes = 28;
/** The flurry fills a cylinder of this radius and height around the top station. */
export const flurry = { radius: 7, height: 7 } as const;

/**
 * A wisp of snow blown off the summit, in local coordinates: `along` runs downwind from the horn, `across` to its
 * side, `y` down from the tip. Wisps stretch and thin as they stream away, so the plume reads from the overview.
 */
export function sampleSpindrift(frame: number, index: number) {
  const age = (frame / 38 + index / spindriftWisps) % 1;
  const width = 4 + 12 * age;
  return {
    along: 0.6 + 26 * age,
    across: 2.4 * Math.sin(index * 2.4) * age,
    // Wisps sink down the lee of the horn as they stream away.
    y: -1 - 11 * age * age + 0.5 * Math.sin(frame * 0.21 + index),
    width,
    height: width * (0.55 - 0.15 * age),
    opacity: Math.min(age * 9, 1) * (1 - Math.max(0, (age - 0.55) / 0.45) ** 2),
  };
}

/** One sprite's fixed traits (0–1), spread by an irrational step so a crowd shows no visible lattice. */
function trait(index: number, lane: number) {
  return (index * 0.618034 + lane * 0.414214) % 1;
}

/** A flake falling and swaying in the flurry cylinder, wrapping from its floor back to its top. */
export function sampleFlurry(frame: number, index: number) {
  const angle = trait(index, 1) * Math.PI * 2;
  const reach = flurry.radius * Math.sqrt(trait(index, 2));
  // About 0.6 m/s at 10 frames per second, each flake at its own pace.
  const fall = frame * (0.05 + 0.025 * trait(index, 3)) + trait(index, 4) * flurry.height;
  const sway = Math.sin(frame * 0.17 + index * 1.7) * 0.45;
  return {
    x: Math.cos(angle) * reach + sway,
    y: flurry.height - (fall % flurry.height),
    z: Math.sin(angle) * reach + sway * 0.5,
    size: 0.1 + 0.06 * trait(index, 5),
  };
}

/** Small life (7b.10): gulls per flock, birds in the crossing flock, fireflies per swarm, sparks, puffs per sea stack. */
export const gullsPerFlock = 4;
export const flockBirds = 9;
export const firefliesPerSwarm = 8;
export const campfireSparks = 6;
export const surfPuffs = 3;
export const leavesPerTree = 3;
/** The flock crosses once every 90 s, taking 32 s. */
export const flockCrossing = { every: 900, frames: 320 } as const;

/** Wing poses for a stepped flap: the tip height, from raised to lowered. */
const flapPoses = [0.9, 0.2, -0.7, 0.2];

/** A gull gliding on its own loop around its flock's centre, flapping now and then. `wings` is the tip height. */
export function sampleGull(frame: number, index: number) {
  const radius = 5 + 6 * trait(index, 1);
  const angle = (frame / (150 + 90 * trait(index, 2)) + trait(index, 3)) * Math.PI * 2 * (index % 2 ? 1 : -1);
  const flap = (frame + Math.floor(trait(index, 4) * 60)) % 60;
  return {
    x: Math.cos(angle) * radius, y: 1.2 * Math.sin(frame * 0.05 + index * 1.9), z: Math.sin(angle) * radius * 0.7,
    // Gliding, the wings hold a raised M.
    wings: flap < 8 ? flapPoses[flap % 4] : 0.55,
  };
}

/** A bird of prey circling on flat wings. */
export function sampleRaptor(frame: number) {
  const angle = frame / 260 * Math.PI * 2;
  return { x: Math.cos(angle) * 16, y: 1.5 * Math.sin(frame * 0.03), z: Math.sin(angle) * 16, wings: 0.12 };
}

/**
 * A bird in the flock's V: `t` 0–1 along its crossing, `back` and `across` from the leader in metres. Undefined
 * between crossings.
 */
export function sampleFlock(frame: number, index: number) {
  const t = (frame % flockCrossing.every) / flockCrossing.frames;
  if (t >= 1) return undefined;
  const row = Math.ceil(index / 2);
  return {
    t, back: row * 1.6, across: (index % 2 ? 1 : -1) * row * 1.3,
    y: 0.3 * Math.sin(frame * 0.4 + index), wings: flapPoses[(frame + index) % 4],
  };
}

/**
 * A fish leaping now and then: `phase` 0–1 through the one-second leap (above 1 it is under water), its offset
 * from the spot, and a `splash` (0–1) where it leaves the water and where it lands.
 */
export function sampleLeap(frame: number, index: number) {
  const period = 50 + Math.floor(40 * trait(index, 1));
  const cycle = (frame + Math.floor(trait(index, 2) * period)) % period;
  const phase = cycle / 10;
  const heading = trait(index, 3) * Math.PI * 2;
  const along = -0.8 + 1.6 * Math.min(phase, 1);
  return {
    x: Math.cos(heading) * along, y: 2.8 * phase * (1 - phase), z: Math.sin(heading) * along, phase,
    splash: cycle < 3 ? 1 - cycle / 3 : cycle >= 9 && cycle < 14 ? 1 - (cycle - 9) / 5 : 0,
  };
}

/** A firefly wandering low around its swarm's centre, blinking: `glow` 0–1. */
export function sampleFirefly(frame: number, index: number) {
  const angle = frame * (0.03 + 0.02 * trait(index, 1)) + trait(index, 2) * Math.PI * 2;
  const reach = 1 + 3 * trait(index, 3);
  const blink = (frame + Math.floor(trait(index, 4) * 30)) % 30;
  return {
    x: Math.cos(angle) * reach + 0.4 * Math.sin(angle * 2.3), y: 0.5 + 0.8 * trait(index, 5) + 0.25 * Math.sin(angle * 3),
    z: Math.sin(angle * 0.8) * reach, glow: blink < 14 ? 1 : blink < 18 ? 0.4 : 0,
  };
}

/** A dragonfly hovering over the water, darting to a new spot every 1.4 s. `wings` flickers between two poses. */
export function sampleDragonfly(frame: number, index: number) {
  const local = frame + index * 5;
  const leg = Math.floor(local / 14);
  const spot = (n: number) => {
    const angle = trait(n + index * 13, 1) * Math.PI * 2;
    const reach = 1.8 * trait(n + index * 13, 2);
    return [Math.cos(angle) * reach, Math.sin(angle) * reach] as const;
  };
  const [from, to] = [spot(leg - 1), spot(leg)];
  const t = Math.min((local % 14) / 3, 1);
  return {
    x: from[0] + (to[0] - from[0]) * t, y: 0.45 + 0.3 * trait(leg + index * 13, 3) + 0.04 * Math.sin(frame),
    z: from[1] + (to[1] - from[1]) * t, wings: frame % 2,
  };
}

/**
 * A leaf falling from a canopy 5.5 m up, swaying and turning over: `flip` −1–1 is its face toward the camera. The
 * breeze carries it 4 m east, clear of the crown that would hide it from above.
 */
export function sampleLeaf(frame: number, index: number) {
  const age = (frame / 80 + trait(index, 1)) % 1;
  return {
    x: 0.7 * Math.sin(age * 12 + index) + 4 * age, y: 5.5 * (1 - age),
    z: 0.5 * Math.cos(age * 9 + index) + 1.5 * (trait(index, 2) - 0.5),
    flip: Math.cos(frame * 0.6 + index * 2), size: 0.42 * Math.min(1, (1 - age) * 12),
  };
}

/** A spark rising from the campfire and cooling: `heat` 1–0. */
export function sampleSpark(frame: number, index: number) {
  const age = (frame / 14 + index / campfireSparks) % 1;
  return {
    x: 0.35 * Math.sin(index * 2.4 + age * 5), y: 0.7 + 3.2 * age, z: 0.35 * Math.cos(index * 1.7 + age * 4),
    heat: 1 - age,
  };
}

/** Spray thrown up when a wave breaks on a sea stack of `radius`, every 4–6 s. Undefined between waves. */
export function sampleSurf(frame: number, index: number, stack: number, radius: number) {
  const period = 44 + Math.floor(20 * trait(stack, 1));
  const age = ((frame + Math.floor(trait(stack, 2) * period)) % period) / 18;
  if (age >= 1) return undefined;
  const angle = trait(stack, 3) * Math.PI * 2 + index * 2.1;
  const reach = radius + 0.6 * age;
  return {
    x: Math.cos(angle) * reach, y: 0.2 + 2.6 * age - 1.4 * age * age, z: Math.sin(angle) * reach,
    size: 0.8 + 1.4 * age, opacity: Math.min(age * 10, 1) * (1 - age) ** 1.5,
  };
}
