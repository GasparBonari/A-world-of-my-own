import type { SurfBreakDef } from "../water/surfBreak";

export type TerrainPoint = readonly [x: number, z: number];

export type FlattenZone = {
  id: string;
  label: string;
  center: TerrainPoint;
  radii: TerrainPoint;
  height: number;
  blend: number;
};

/** A stone flight from `foot` straight toward `head`, reaching the ground height at `head`. Treads follow the terrain. */
export type TrailFlight = { foot: TerrainPoint; head: TerrainPoint; width: number };

export type IslandPath = {
  id: string;
  width: number;
  points: readonly TerrainPoint[];
  /** Steep pitches climbed by steps (`locations/trailSteps.ts`). */
  steps?: readonly TrailFlight[];
  /** Rope fences stand on each side where the ground falls at least this far just beyond the edge. */
  fenceDrop?: number;
};

/** A control point on a river's centreline. Values interpolate along its length. */
export type RiverPoint = {
  at: TerrainPoint;
  /** Water surface height. A steep drop between two points becomes a waterfall. */
  surface: number;
  /** Width of the level bed. */
  width: number;
  /** Bed depth below the surface. */
  depth: number;
};

export type IslandRiver = {
  id: string;
  /** Horizontal run from the bed edge to the bank top, which stands `freeboard` above the water. */
  bank: number;
  freeboard: number;
  /** Level width of each bank top, at least a grid cell so water never spills across a cell. */
  crest: number;
  /** Distance beyond the crest over which the banks return to the natural terrain. */
  blend: number;
  /** Points from source to mouth. */
  points: readonly RiverPoint[];
};

export type IslandDefinition = {
  seed: number;
  gridRadius: number;
  spacing: number;
  coast: {
    radii: readonly number[];
    noise: number;
    /** Sea cliffs off the beach: mean height, the inland depth of the face, and how far the height wanders. */
    cliff: { height: number; width: number; variation: number };
  };
  peak: {
    center: TerrainPoint;
    radii: TerrainPoint;
    /** Summit height, including the spire. */
    height: number;
    /** Dome exponent: higher keeps the foot gentle and steepens the upper slopes. */
    profile: number;
    /** A steeper horn on top of the dome: radius as a fraction of the peak radii, and its share of the height. */
    spire: { radius: number; rise: number };
    /**
     * A lower second summit beside the horn, so the mountain is not a symmetric cone: its offset from the centre
     * in metres, radius as a fraction of the peak radii, and height above the dome.
     */
    shoulder: { offset: TerrainPoint; radius: number; rise: number };
    /** Noise-masked cliff bands: terraces of `step` metres between two heights, with risers `riser` of each step. */
    crags: { from: number; to: number; step: number; riser: number };
    /** Mean snow line. The terrain shader rags it, and scatter dusts what grows near it. */
    snowLine: number;
  };
  beach: { southness: TerrainPoint; width: number; arrival: TerrainPoint };
  /**
   * Sea stacks off the rocky coast: seeded clusters of shoals whose tops stay just under the surface, so the
   * ocean rings them with foam and the land stays one piece. Tall rocks stand on them (seaStacks.ts).
   */
  stacks: {
    clusters: number;
    perCluster: number;
    /** Distance from the shoreline, metres. */
    offshore: TerrainPoint;
    radius: TerrainPoint;
    top: number;
  };
  flattenZones: readonly FlattenZone[];
  paths: readonly IslandPath[];
  /**
   * Signposts beside trail junctions, each with a board pointing along a trail and lettered with where it leads
   * (`signposts.ts`, 7d.11).
   */
  signposts: readonly { at: TerrainPoint; boards: readonly { trail: string; label: string }[] }[];
  rivers: readonly IslandRiver[];
  /** The surf break off the beach: its sandbar is part of the seabed (`water/surfBreak.ts`, 9.1). */
  surf: SurfBreakDef;
};

const beachArrival = [12, 108] as const;
const cabinTrailhead = [22, 62] as const;
export const forestCrossing = { center: [-22.5, 56], halfSpan: 5.5 } as const;
const liftBase = [-80, -17] as const;
const liftStepsFoot = [-80, -5.9] as const;
const liftStepsHead = [-79.4, -12] as const;
/** Where the headland trail meets the foot of the lighthouse steps. */
const headlandStepsFoot = [95.4, 17.05] as const;
const lighthouseKnoll = [114, 4] as const;
const [crossingX, crossingZ] = forestCrossing.center;

export const islandDef = {
  seed: 2719,
  gridRadius: 160,
  spacing: 2,
  coast: {
    // Equally spaced headings beginning at east (+X), turning toward south (+Z).
    radii: [140, 123, 108, 121, 119, 124, 132, 133, 119, 115, 109, 117],
    noise: 8,
    cliff: { height: 8, width: 4, variation: 3 },
  },
  peak: {
    center: [-46, -50], radii: [88, 85], height: 64, profile: 1.6,
    spire: { radius: 0.4, rise: 16 },
    shoulder: { offset: [26, -14], radius: 0.24, rise: 14 },
    crags: { from: 20, to: 48, step: 8, riser: 0.15 },
    snowLine: 30,
  },
  beach: { southness: [0.72, 0.92], width: 18, arrival: beachArrival },
  stacks: { clusters: 14, perCluster: 3, offshore: [5, 13], radius: [2, 3.2], top: -0.3 },
  flattenZones: [
    { id: "cabin", label: "Cabin plateau", center: [22, 50], radii: [15, 13], height: 7, blend: 14 },
    // Reserved for the ski lift's base station (7.10), below the peak's cliff bands. Its wide blend eases the
    // trail's climb, and the campsite, applied after it, keeps its own core level.
    { id: "liftBase", label: "Ski lift base", center: liftBase, radii: [7, 5], height: 17.5, blend: 16 },
    // A shelf below the summit for the lift's top station.
    { id: "liftTop", label: "Ski lift top", center: [-57.5, -41.5], radii: [4.5, 3.5], height: 39, blend: 4 },
    { id: "campsite", label: "Campsite flat", center: [-86, 20], radii: [16, 13], height: 10, blend: 14 },
    // A knoll 5 m above the headland trail, dropping into the east sea cliff; steps climb its south-west side.
    { id: "lighthouse", label: "East headland", center: lighthouseKnoll, radii: [11, 9], height: 17, blend: 8 },
  ],
  paths: [
    { id: "beach", width: 3, points: [beachArrival, [7, 96], [14, 81], [23, 73], cabinTrailhead] },
    { id: "porch", width: 1.85, points: [cabinTrailhead, [23.65, 55.65]] },
    { id: "forest", width: 2.5, points: [
      cabinTrailhead, [-6, 59], [crossingX + forestCrossing.halfSpan, crossingZ],
      [crossingX - forestCrossing.halfSpan, crossingZ], [-32, 54], [-52, 45], [-73, 34], [-86, 20],
    ] },
    // A trodden clearing around the campfire, where the forest trail ends.
    { id: "campfire", width: 6.5, points: [[-85.4, 21.6], [-89.6, 16.6]] },
    {
      id: "headland", width: 2.5, points: [cabinTrailhead, [48, 57], [69, 43], [83, 27], [94, 18], headlandStepsFoot],
      steps: [{ foot: headlandStepsFoot, head: lighthouseKnoll, width: 2 }],
    },
    // From the top of the steps to the lighthouse door, with a branch to the keeper's cottage.
    { id: "lighthouse", width: 1.8, points: [[103.6, 11.3], [110, 7.2], [115.6, 4.8], [118, 3]] },
    { id: "keeper", width: 1.4, points: [[109.6, 7.6], [109.7, 2.1]] },
    // From the campfire clearing up the peak's south-west flank: one switchback across the scarp below the lift base,
    // then a flight straight up its top.
    {
      id: "lift", width: 2.2, fenceDrop: 1.2,
      points: [[-83.6, 19], [-79.2, 15.2], [-76.6, 6], [-76.6, 3], [-91, -1.6], liftStepsFoot, liftStepsHead, liftBase],
      steps: [{ foot: liftStepsFoot, head: liftStepsHead, width: 2 }],
    },
  ],
  signposts: [
    { at: [18.6, 65], boards: [
      { trail: "headland", label: "Lighthouse" }, { trail: "forest", label: "Campsite" },
      { trail: "beach", label: "Beach" }, { trail: "porch", label: "Cabin" },
    ] },
    { at: [-80.5, 19.6], boards: [{ trail: "lift", label: "Ski lift" }, { trail: "forest", label: "Cabin" }] },
    { at: [-83, -13.5], boards: [{ trail: "lift", label: "Campsite" }] },
  ],
  rivers: [
    {
      id: "river",
      bank: 2,
      freeboard: 0.5,
      crest: 3,
      blend: 7,
      points: [
        { at: [-33, -35], surface: 29.2, width: 3.2, depth: 0.7 },
        { at: [-29, -27], surface: 26.4, width: 2.8, depth: 0.6 },
        { at: [-30.5, -19], surface: 23.8, width: 2.8, depth: 0.6 },
        // The waterfall: a 7.6 m drop over the lip of the peak's lower cliff band.
        { at: [-27, -12], surface: 21.4, width: 2.6, depth: 0.5 },
        { at: [-26.4, -9.6], surface: 13.8, width: 4, depth: 1.2 },
        { at: [-22.5, -2], surface: 13.3, width: 4.2, depth: 1.1 },
        { at: [-25, 8], surface: 12.8, width: 3.6, depth: 0.9 },
        { at: [-20.5, 18], surface: 12, width: 3.4, depth: 0.9 },
        { at: [-21.5, 27], surface: 11.1, width: 3.4, depth: 0.9 },
        { at: [-26.5, 36], surface: 9.9, width: 3.4, depth: 0.9 },
        { at: [-24, 46], surface: 8.9, width: 3.6, depth: 0.9 },
        { at: forestCrossing.center, surface: 8.4, width: 4.2, depth: 0.9 },
        { at: [-26.5, 65], surface: 7.7, width: 3.6, depth: 0.9 },
        { at: [-25, 73], surface: 6.5, width: 3.6, depth: 0.9 },
        { at: [-31, 82], surface: 3.9, width: 3.8, depth: 0.9 },
        { at: [-33.5, 92], surface: 1.8, width: 4.2, depth: 0.9 },
        { at: [-39, 102], surface: 0.6, width: 4.6, depth: 0.9 },
        { at: [-42, 111], surface: 0.15, width: 5, depth: 0.9 },
        { at: [-45, 120], surface: -0.4, width: 5.5, depth: 1 },
      ],
    },
  ],
  surf: {
    seed: 0x5f1,
    area: { x: [-50, 64], z: [92, 194] },
    spawn: 186,
    speed: 2.5,
    // An A-frame off the middle of the beach: a short, quick left and a long right that runs past the sand. The bar
    // stays outside the beach shelf, which would otherwise close waves out before the peel reaches them.
    peak: [-4, 150],
    peel: { left: { speed: 6, reach: 22 }, right: { speed: 5, reach: 46 } },
    // A steep seaward flank keeps the seabed grid's edge (z = 160) deep.
    bar: { depth: 1.8, slope: [0.4, 1.1], breaks: 1.1 },
    sets: { every: [40, 60], waves: [3, 5], spacing: [7, 9], height: [1.4, 2.2] },
    lull: { spacing: [6, 8], height: [0.4, 0.7] },
    // Leave room to build speed before the peak breaks under a shoreward paddler.
    lineup: { center: [-3, 158], radius: 5 },
    // The river mouth, past the left end of the bar.
    channel: [-42, -31],
  },
} as const satisfies IslandDefinition;
