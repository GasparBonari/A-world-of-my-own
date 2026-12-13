import { latticeValue } from "../terrain/heightField";
import type { TerrainPoint } from "../terrain/islandDef";

/**
 * The surf break off the beach (9.1, D111). Sets of waves roll toward −Z, steepen as they near a chevron sandbar,
 * break first at its peak and peel along it each way, then run to the sand as whitewater. Smaller waves cross the
 * bar and break in the shallows. Everything is a function of time, so the ocean, the sound and the surf game can
 * each ask what the sea is doing at any moment and agree.
 */
export type Range = readonly [min: number, max: number];

type Peel = { /** How fast the breaking section runs along the crest, m/s. */ speed: number; /** Bar length from the peak. */ reach: number };

export type SurfBreakDef = {
  seed: number;
  /** The patch of sea the waves live in, in world X and Z. */
  area: { x: Range; z: Range };
  /** Where crests appear, and how fast they travel toward −Z. */
  spawn: number;
  speed: number;
  /** Where sets break first. */
  peak: TerrainPoint;
  /** Each side of the peak: left toward −X, right toward +X. */
  peel: { left: Peel; right: Peel };
  /** The sandbar under the break line: top depth, flank slopes (shoreward, seaward), and the smallest wave that breaks on it. */
  bar: { depth: number; slope: Range; breaks: number };
  sets: { every: Range; waves: Range; spacing: Range; height: Range };
  /** Small waves between sets, which only break in the shallows. */
  lull: { spacing: Range; height: Range };
  /** Where a surfer waits for sets, just outside the peak. */
  lineup: { center: TerrainPoint; radius: number };
  /** X range beside the bar where waves stay unbroken until the shallows: the easy way out. */
  channel: Range;
};

export type Wave = { start: number; height: number; set: boolean };

/** One wave's state at a column of the patch. */
export type Crest = {
  /** Crest position along Z. */
  z: number;
  height: number;
  broken: boolean;
  /** Seconds since this column broke. */
  age: number;
  /** 0 far from breaking, 1 about to break. */
  steep: number;
  /** 1 right beside the breaking section, where the face is steepest. */
  pocket: number;
};

export type SetCrest = Crest & { start: number; face: number; faceWidth: number };

/** What the sea surface is doing at one point. `flow` is the water's speed along Z (negative is shoreward). */
export type SurfPoint = {
  lift: number; foam: number; face: number; crest: number; flow: number; broken: boolean;
  /** Strength and spawn time of the whitewater front, if it reaches this point. */
  bore: number; boreStart: number | null;
};

/** Breaking starts once water is shallower than this multiple of the wave height. */
const breakDepth = 1.25;

const unit = (value: number) => Math.min(1, Math.max(0, value));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const roll = (seed: number, n: number, salt: number) => 0.5 + 0.5 * latticeValue(seed, n, salt);
const pick = ([min, max]: Range, t: number) => mix(min, max, t);

/** Seconds from spawn until a crest leaves the shore edge of the patch. */
export function waveLife(def: SurfBreakDef) {
  return (def.spawn - def.area.z[0]) / def.speed;
}

function setStart({ seed, sets }: SurfBreakDef, n: number) {
  const mean = (sets.every[0] + sets.every[1]) / 2;
  // Half the spread each side keeps consecutive sets inside `every`.
  return n * mean + (sets.every[1] - sets.every[0]) / 4 * (2 * roll(seed, n, 1) - 1);
}

/** Set `n` and the lull after it, in start order. */
function setWaves(def: SurfBreakDef, n: number): Wave[] {
  const { seed, sets, lull } = def;
  const waves: Wave[] = [];
  const count = Math.min(sets.waves[1], Math.floor(pick(sets.waves, roll(seed, n, 2)) + 0.5));
  let start = setStart(def, n);
  for (let index = 0; index < count; index++) {
    if (index > 0) start += pick(sets.spacing, roll(seed, n * 8 + index, 3));
    waves.push({ start, height: pick(sets.height, roll(seed, n * 8 + index, 4)), set: true });
  }
  const next = setStart(def, n + 1) - sets.spacing[0];
  for (let index = 0; ; index++) {
    start += pick(lull.spacing, roll(seed, n * 32 + index, 5));
    if (start > next) return waves;
    waves.push({ start, height: pick(lull.height, roll(seed, n * 32 + index, 6)), set: false });
  }
}

/** Every wave on the patch at `time`, oldest first. */
export function surfWaves(def: SurfBreakDef, time: number): Wave[] {
  const mean = (def.sets.every[0] + def.sets.every[1]) / 2;
  const first = Math.floor((time - waveLife(def) - def.sets.every[1]) / mean) - 1;
  const life = waveLife(def);
  const waves: Wave[] = [];
  for (let n = first; n <= Math.floor(time / mean) + 1; n++) {
    for (const wave of setWaves(def, n)) if (wave.start <= time && time <= wave.start + life) waves.push(wave);
  }
  return waves;
}

/** Where the bar breaks a crest at `x`, or −∞ beside it. */
export function barLine({ peak, peel, speed }: SurfBreakDef, x: number) {
  const side = x < peak[0] ? peel.left : peel.right;
  const distance = Math.abs(x - peak[0]);
  return distance > side.reach ? -Infinity : peak[1] - distance * speed / side.speed;
}

/** The seabed the bar raises at a point, for the height field. */
export function barHeight(def: SurfBreakDef, x: number, z: number) {
  const { peak, peel, bar } = def;
  const reach = x < peak[0] ? peel.left.reach : peel.right.reach;
  const beyond = Math.max(0, Math.abs(x - peak[0]) - reach);
  // The bar runs on past each end, sinking, so its ends taper rather than stop.
  const line = barLine(def, x - Math.sign(x - peak[0]) * beyond);
  return -bar.depth - (z < line ? bar.slope[0] : bar.slope[1]) * Math.abs(z - line) - 2 * bar.slope[0] * beyond;
}

function edgeFade({ area }: SurfBreakDef, x: number) {
  return unit((Math.min(x - area.x[0], area.x[1] - x) - 2) / 10);
}

/** One wave at column `x`. `depth` is the water depth under its crest. */
export function crestAt(def: SurfBreakDef, wave: Wave, time: number, x: number, depth: number): Crest {
  const { spawn, speed, peak, peel } = def;
  const z = spawn - speed * (time - wave.start);
  const height = wave.height * edgeFade(def, x) * unit((spawn - z) / 8);
  if (height < 0.01) return { z, height: 0, broken: false, age: 0, steep: 0, pocket: 0 };
  const bar = wave.height >= def.bar.breaks ? barLine(def, x) : -Infinity;
  const onBar = z <= bar;
  const broken = onBar || depth < height * breakDepth;
  const nearBar = bar > -Infinity ? 1 - (z - bar) / 12 : 0;
  const steep = unit(Math.max(nearBar, (2.5 * height - depth) / (1.25 * height)));
  let pocket = 0;
  if (!broken && bar > -Infinity && z <= peak[1]) {
    // How far the breaking section has run along this side, and how close this column is to its end.
    const side = x < peak[0] ? peel.left : peel.right;
    pocket = 1 - unit(Math.abs(Math.abs(x - peak[0]) - (peak[1] - z) * side.speed / speed) / 6);
  }
  return { z, height, broken, age: onBar ? (bar - z) / speed : broken ? 0.5 : 0, steep, pocket };
}

/** A smooth bump of height 1 at `u = 0`, reaching zero `front` metres ahead and `back` metres behind. */
function bump(u: number, front: number, back: number) {
  const t = u < 0 ? u / front : u / back;
  return Math.abs(t) >= 1 ? 0 : (1 - t * t) ** 2;
}

/** Where a crest's shape reaches along Z: [ahead, behind]. */
export const crestExtent = [4.5, 12] as const;

const faceWidth = ({ steep, pocket }: Crest) => mix(crestExtent[0], 1.4, steep * steep) * (1 - 0.3 * pocket);

/**
 * The surface at offset `u` behind a crest (negative is ahead of it, shoreward), over water `depth` deep.
 * Unbroken waves steepen toward the break and steepest beside the breaking section. Broken waves are low bores
 * of whitewater trailing foam.
 */
export function surfaceAt(def: SurfBreakDef, crest: Crest, u: number, depth: number, out: SurfPoint): SurfPoint {
  const { height, steep, pocket, age } = crest;
  if (crest.broken) {
    const shape = bump(u, 1.2, 3.5);
    const trail = Math.min(10, 1.5 + def.speed * age);
    const fresh = 1 - 0.6 * unit((age - 6) / 10);
    out.lift = Math.min(height * mix(0.7, 0.35, unit(age / 8)), 0.45 * depth) * shape;
    out.foam = (u > -1.2 && u < 1.5 ? 1 : u >= 1.5 && u < 1.5 + trail ? 0.85 * (1 - (u - 1.5) / trail) : 0) * fresh;
    out.face = 0;
    out.crest = shape;
    out.flow = -def.speed * (0.25 + 0.55 * shape) * fresh;
    // The moving front carries the hit. Trailing foam still drifts shoreward.
    out.bore = shape >= 0.32 && depth > 0 ? height * fresh : 0;
  } else {
    const front = faceWidth(crest);
    const peakHeight = height * (0.75 + 0.35 * steep) * (1 + 0.15 * pocket);
    const shape = bump(u, front, mix(7, 5, steep));
    const t = u / front;
    // The front face's slope, from the bump's derivative.
    const slope = u < 0 && t > -1 ? peakHeight / front * -4 * t * (1 - t * t) : 0;
    out.lift = Math.min(peakHeight * shape, 0.6 * depth);
    out.foam = Math.abs(u) < 0.7 ? Math.max(unit((steep - 0.85) / 0.15) * 0.5, pocket * 0.9) : 0;
    out.face = unit(slope / 1.6);
    out.crest = shape;
    out.flow = -def.speed * 0.15 * shape;
    out.bore = 0;
  }
  out.broken = crest.broken;
  return out;
}

/** Overlapping waves share the highest surface and the strongest front. */
function mergeSurf(into: SurfPoint, point: SurfPoint, waveStart: number) {
  const foam = Math.max(into.foam, point.foam);
  const bore = Math.max(into.bore, point.bore);
  const boreStart = point.bore > into.bore ? waveStart : into.boreStart;
  if (point.lift >= into.lift) Object.assign(into, point);
  into.foam = foam;
  into.bore = bore;
  into.boreStart = boreStart;
  return into;
}

export function emptySurfPoint(): SurfPoint {
  return { lift: 0, foam: 0, face: 0, crest: 0, flow: 0, broken: false, bore: 0, boreStart: null };
}

/**
 * Samples the sea for gameplay. `seabed` is the terrain height; where waves overlap, the highest wins.
 */
export function createSurfBreak(def: SurfBreakDef, seabed: (x: number, z: number) => number) {
  const depthAt = (x: number, z: number) => Math.max(0, -seabed(x, z));
  const wavePoint = emptySurfPoint();
  const scratch = emptySurfPoint();
  let sampledTime = NaN;
  let active: Wave[] = [];

  function wavesAt(time: number) {
    if (time !== sampledTime) {
      active = surfWaves(def, time);
      sampledTime = time;
    }
    return active;
  }

  function column(time: number, wave: Wave, x: number) {
    return crestAt(def, wave, time, x, depthAt(x, def.spawn - def.speed * (time - wave.start)));
  }

  function sample(time: number, x: number, z: number, out = emptySurfPoint()): SurfPoint {
    Object.assign(out, emptySurfPoint());
    if (x < def.area.x[0] || x > def.area.x[1] || z < def.area.z[0] || z > def.area.z[1]) return out;
    const depth = depthAt(x, z);
    for (const wave of wavesAt(time)) {
      const crest = column(time, wave, x);
      const u = z - crest.z;
      if (u < -crestExtent[0] || u > crestExtent[1]) continue;
      mergeSurf(out, surfaceAt(def, crest, u, depth, wavePoint), wave.start);
    }
    return out;
  }

  return {
    def,
    sample,
    /** Set crests at the board's column, with the extent and local slope of each face. */
    setCrests(time: number, x: number, z: number): SetCrest[] {
      const depth = depthAt(x, z);
      return wavesAt(time).filter((wave) => wave.set).map((wave) => {
        const crest = column(time, wave, x);
        const { face } = surfaceAt(def, crest, z - crest.z, depth, wavePoint);
        return { ...crest, start: wave.start, face, faceWidth: faceWidth(crest) };
      });
    },
    /** Surface height above sea level. */
    height: (time: number, x: number, z: number) => sample(time, x, z, scratch).lift,
    /** Surface slope (rise per metre along X and Z), by central differences. */
    slope(time: number, x: number, z: number) {
      const step = 0.25;
      const at = (dx: number, dz: number) => sample(time, x + dx, z + dz, scratch).lift;
      return { x: (at(step, 0) - at(-step, 0)) / (2 * step), z: (at(0, step) - at(0, -step)) / (2 * step) };
    },
    /** True where whitewater covers the point. */
    broken: (time: number, x: number, z: number) => {
      const point = sample(time, x, z, scratch);
      return point.broken && point.foam > 0.5;
    },
  };
}

/** How loud the break is, 0–1: fresh breaks at the peak, louder for bigger waves. */
export function surfRoar(def: SurfBreakDef, time: number, depthAtPeak: (z: number) => number) {
  let roar = 0;
  for (const wave of surfWaves(def, time)) {
    const z = def.spawn - def.speed * (time - wave.start);
    const crest = crestAt(def, wave, time, def.peak[0], depthAtPeak(z));
    if (crest.broken) roar += crest.height / 2.2 * (1 - unit(crest.age / 8));
  }
  return unit(roar);
}
