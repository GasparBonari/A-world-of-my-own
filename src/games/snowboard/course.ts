export const snowboardTargetSpeed = 9;

const sectionLength = 64;
const halfWidth = 23;
const bankStart = 13;
const bankWidth = 5;
const bankHeight = 1.4;
const lineRadius = 1.25;

const features = {
  tree_pine: { kind: "pine", radius: 2.15 },
  rock: { kind: "rock", radius: 1.6 },
  rock_round: { kind: "rock", radius: 1.25 },
  rock_slab: { kind: "rock", radius: 1.75 },
  slalom_gate_red: { kind: "gate", radius: 1 },
  slalom_gate_blue: { kind: "gate", radius: 1 },
  kicker: { kind: "kicker", radius: 3.2 },
  kicker_big: { kind: "kicker", radius: 4.5 },
  course_flag: { kind: "flag", radius: 0.85 },
  pickup: { kind: "pickup", radius: 0.4 },
} as const;

type FeatureVariant = keyof typeof features;
type Position = { x: number; y: number; z: number };

export type CourseFeature = Position & {
  variant: FeatureVariant;
  kind: (typeof features)[FeatureVariant]["kind"];
  distance: number;
  /** Radius of the ground footprint, in metres. */
  radius: number;
};

type CourseShape = {
  /** Metres along −Z, from start to finish. */
  length: number;
  centerXs: readonly number[];
};

export type SnowboardCourse = CourseShape & {
  halfWidth: number;
  lineRadius: number;
  features: readonly CourseFeature[];
};

function randomSource(seed: number) {
  // Mulberry32 uses the same 32-bit arithmetic as the model generators.
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = Math.imul(state ^ (state >>> 15), state | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 0x100000000;
  };
}

function smoothstep(value: number) {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

/** Sample the snow in world metres. Offset is across the strip, positive toward +X. */
export function sampleCourse(course: CourseShape, distance: number, offset = 0): Position {
  const section = Math.max(0, Math.min(course.centerXs.length - 2, Math.floor(distance / sectionLength)));
  const blend = smoothstep(distance / sectionLength - section);
  const centerX = course.centerXs[section] + (course.centerXs[section + 1] - course.centerXs[section]) * blend;
  const z = course.length / 2 - distance;
  const bank = smoothstep((Math.abs(offset) - bankStart) / bankWidth) * bankHeight;
  const roll = Math.sin(distance * 2 * Math.PI / sectionLength) * 0.65;
  return { x: centerX + offset, y: z * 0.18 + roll + bank, z };
}

/** Generate a run from a 32-bit seed, in downhill order. The center line stays clear from start to finish. */
export function generateCourse(seed: number): SnowboardCourse {
  const random = randomSource(seed);
  const sections = 7 + Math.floor(random() * 4);
  const firstBend = random() < 0.5 ? -1 : 1;
  const centerXs = [0];
  for (let section = 1; section < sections; section++) {
    const side = section % 2 === 1 ? firstBend : -firstBend;
    centerXs.push(side * (8 + random() * 3.5));
  }
  centerXs.push(0);

  const shape = { length: sections * sectionLength, centerXs };
  const placements: CourseFeature[] = [];
  function place(variant: FeatureVariant, distance: number, offset: number) {
    placements.push({ variant, distance, ...features[variant], ...sampleCourse(shape, distance, offset) });
  }

  const rocks = ["rock", "rock_round", "rock_slab"] as const;
  function rock() {
    return rocks[Math.floor(random() * rocks.length)];
  }

  function scenery(distance: number) {
    const side = random() < 0.5 ? -1 : 1;
    place("tree_pine", distance, side * (17 + random() * 2.5));
    place(rock(), distance, -side * (17 + random() * 2.5));
  }

  for (let section = 0; section < sections; section++) {
    // Rows stay at least six metres apart after jitter. Larger features share a
    // row only with the outer scenery, with at least eight metres between roots.
    const row = (metres: number) => section * sectionLength + metres + (random() * 2 - 1);
    scenery(row(8));
    place("slalom_gate_red", row(16), firstBend * (4 + random()));
    place("pickup", row(24), firstBend * (3 + random() * 1.5));

    const middle = row(32);
    const side = section % 4 < 2 ? -firstBend : firstBend;
    if (section % 2 === 0) {
      place(rock(), middle, side * (7.5 + random()));
    } else {
      place(section % 4 === 1 ? "kicker" : "kicker_big", middle, side * (8.5 + random() * 0.5));
    }
    scenery(middle);

    place("pickup", row(40), -firstBend * (3 + random() * 1.5));
    place("slalom_gate_blue", row(48), -firstBend * (4 + random()));
    const edge = row(56);
    place("course_flag", edge, -bankStart);
    place("course_flag", edge, bankStart);
    scenery(edge);
  }

  return { ...shape, halfWidth, lineRadius, features: placements };
}
