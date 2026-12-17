import type { InteractionAction } from "../../state/interactionStore";
import type { DioramaView, LandmarkId } from "../../state/worldStore";
import type { Collider } from "../collision/colliders";
import type { FaunaMotion, FaunaZone } from "../fauna/behaviour";
import type { PlayerSpawn } from "../player/controller";
import { seaStacks, type HeightField } from "../terrain/heightField";
import { forestCrossing, islandDef, type TerrainPoint } from "../terrain/islandDef";
import { createRivers, riverStations, waterfallSlope } from "../terrain/river";
import { groveAt, groves, type ScatterModel, type ScatterPlacement } from "../terrain/scatter";
import { withBridgeGround } from "../locations/bridgeGround";
import { withCabinGround } from "../locations/cabinGround";
import { stepProfile, trailFlights, withTrailSteps } from "../locations/trailSteps";
import { cabinInterior } from "./cabinInterior";

type CabinTravel = { stand: TerrainPoint; view?: DioramaView };

const [cabinZone] = islandDef.flattenZones;
const [beachX, beachZ] = islandDef.beach.arrival;

// The cabin sits behind the plateau centre so its porch and steps meet the trail.
const cabinSetback = 1.2;

const cabinInteractions = {
  computer: { panel: "projects" },
  bookshelf: { panel: "skills" },
  notebook: { panel: "about" },
  documents: { panel: "cv" },
  phone: { panel: "contact" },
} satisfies Record<string, InteractionAction>;

export const outdoorInteractions = {
  ski_lift: { game: "snowboard", label: "Ride the lift" },
  surfboard: { game: "surf", label: "Go surfing" },
  // Easter eggs (10.8): each shows a short note, and two play an effect in the world.
  lighthouse: { label: "Signal the ships", note: "lighthouse", effect: "morse" },
  bottle: { label: "Open the bottle", note: "bottle" },
  troll_sign: { label: "Read the sign", note: "troll" },
  sandcastle: { label: "Knock it over", effect: "sandcastle" },
} satisfies Record<string, InteractionAction>;

export const cabin = {
  model: "cabin",
  position: [cabinZone.center[0], cabinZone.height, cabinZone.center[1] - cabinSetback],
  interiorFocus: [0, 1.63, 0.57],
  interiorFitWidth: 16.5,
  interiorExploreDistances: [3.4, 4.7],
  furnishings: cabinInterior,
  butterflies: [[-3.6, 1.05, 6.15], [2.4, 0.95, 6.6], [5.05, 1.2, 5.55]],
  interactions: cabinInteractions,
  // Clear floor positions next to each object's ix_* camera anchor, in cabin-local XZ.
  travel: {
    computer: { stand: [-3.05, 0.85], view: 0 },
    bookshelf: { stand: [-3.6, -2.55], view: 0 },
    notebook: { stand: [-0.5, 0.5] },
    documents: { stand: [-3.45, -0.5], view: 0 },
    phone: { stand: [2.6, -0.52] },
  } satisfies Record<keyof typeof cabinInteractions, CabinTravel>,
  // Interactables used from a seat: the player sits on that furnishing's `spawn_seat` and types.
  seats: { computer: "chair" } satisfies Partial<Record<string, string>>,
  decorations: [
    { model: "rain_barrel", x: 25.65, z: 53.73, height: 0.5, yaw: 0.12 },
    { model: "meadow_flowers", x: 17.45, z: 54.95, yaw: 0.6 },
    { model: "meadow_flowers", x: 20.25, z: 57.42, yaw: 1.8 },
    { model: "meadow_flowers", x: 26.4, z: 56.9, yaw: 1.4 },
    { model: "meadow_flowers", x: 28.95, z: 53.55, yaw: 0.25 },
    { model: "porch_planter", x: 19.2, z: 53.83, height: 0.5, yaw: 0.35 },
    { model: "porch_planter", x: 21.65, z: 54.15, height: 0.5, yaw: 2 },
    { model: "rope_fence", x: 19.93, z: 57.9, yaw: 0.17 },
    { model: "rope_fence", x: 27.1, z: 57.6, yaw: -0.22 },
  ] satisfies readonly { model: string; x: number; z: number; height?: number; yaw: number }[],
} as const;

export const cabinPropModels = [...new Set([...cabin.decorations, ...cabin.furnishings].map(({ model }) => model))];

export const beach = {
  model: "beach_gear",
  position: [beachX - 4.1, beachZ - 1.8],
  yaw: 0.3,
} as const;

export const faunaPopulations: readonly {
  poses: readonly [string, ...string[]];
  motion: FaunaMotion;
  /** One range per animal, with the Low tier's ranges first. */
  zones: readonly FaunaZone[];
  lowCount?: number;
}[] = [
  {
    poses: ["crab", "crab_scuttle_left", "crab_scuttle_right"],
    motion: { speed: 0.8, flee: { radius: 3.5, speed: 3.4 }, yawOffset: Math.PI / 2 },
    zones: [
      { center: [15, 113.5], radius: 6, stops: [[14.5, 109.5], [16, 111.7], [14.5, 113.8]], refuge: [13.5, 118.3] },
      { center: [-55, 103.5], radius: 5, stops: [[-56, 101], [-55, 102.2], [-53.5, 103]], refuge: [-55, 106.3] },
      { center: [-18, 120.5], radius: 5.5, stops: [[-20, 118.2], [-17, 119], [-16, 120]], refuge: [-18, 124.3] },
      { center: [41, 90.5], radius: 5.5, stops: [[39.5, 88.5], [42.5, 90], [40.5, 92]], refuge: [42, 95] },
    ],
  },
  {
    poses: ["rabbit", "rabbit_bound", "rabbit_tuck"],
    motion: { speed: 1.1, flee: { radius: 3.8, speed: 4.2 }, arc: { height: 0.36, pitch: 0.17, frames: 5 } },
    zones: [
      { center: [-11.8, 68.2], radius: 4, stops: [[-12.6, 66.8], [-14.3, 69], [-11.3, 70.5], [-8.75, 67]] },
      { center: [81, 49], radius: 5, stops: [[78.5, 48], [81.5, 51], [83.5, 46.5]] },
      { center: [-97, 35], radius: 5, stops: [[-98, 32], [-95, 34.5], [-99.5, 36.5]] },
    ],
  },
  {
    poses: ["deer", "deer_gallop_extend", "deer_gallop_gather"],
    motion: { speed: 1.45, flee: { radius: 6, speed: 5.8 }, arc: { height: 0.24, pitch: 0.07, frames: 4 } },
    zones: [
      // On the open east bank south of the bridge, across the river from the forest trail's landing (owner).
      { center: [-14, 46], radius: 5.5,
        stops: [[-16.5, 44], [-15, 48.5], [-12, 47], [-13, 42.5]], refuge: [-13.5, 41] },
      { center: [-13, 2], radius: 5.5, stops: [[-16, 0], [-15.5, 4], [-14, -1]], refuge: [-9.5, -0.5] },
    ],
  },
  {
    poses: ["mountain_goat", "mountain_goat_leap", "mountain_goat_land"],
    motion: { speed: 3, flee: { radius: 4.2, speed: 4.1 }, arc: { height: 0.78, pitch: 0.15, frames: 13 } },
    zones: [
      { center: [-54, -71.5], radius: 4, stops: [[-56.5, -71.5], [-53.5, -72.6], [-51.5, -71.4]], refuge: [-55, -73.2] },
      { center: [-25, -56], radius: 4, stops: [[-27.5, -56], [-24.5, -55.5], [-22.5, -56.5]], refuge: [-24, -57.5] },
    ],
  },
  {
    poses: ["dolphin", "dolphin_stroke_up", "dolphin_stroke_down"],
    motion: { speed: 4.1, arc: { height: 2.25, pitch: 0.5, frames: 14 } },
    // Keep an offshore circuit on each coast on Low.
    lowCount: 2,
    zones: [
      // East of the surf break (islandDef.surf) and south of the sailboat's route.
      { center: [72, 150], radius: 8, height: -0.94,
        stops: [[66, 148], [74, 144], [78, 151], [70, 156]] },
      { center: [153, 49], radius: 8, height: -0.94,
        stops: [[148, 45], [156, 43], [159, 50], [152, 55]] },
      // West of the surf break, well clear of its waves (owner).
      { center: [-85, 160], radius: 8, height: -0.94,
        stops: [[-91, 158], [-83, 154], [-79, 161], [-87, 166]] },
      { center: [150, -52], radius: 8, height: -0.94,
        stops: [[145, -56], [153, -59], [156, -52], [149, -47]] },
    ],
  },
  // More sea life (10.6). A sea turtle cruises the bay east of the beach with its shell and flipper tops above the
  // water, stroking about once a second: each pose holds for three sprite frames.
  {
    poses: [
      "sea_turtle", "sea_turtle_stroke_forward", "sea_turtle_stroke_forward", "sea_turtle_stroke_forward", "sea_turtle",
      "sea_turtle_stroke_back", "sea_turtle_stroke_back", "sea_turtle_stroke_back", "sea_turtle",
    ],
    motion: { speed: 0.7 },
    zones: [{ center: [71, 103], radius: 5, height: -0.1, stops: [[68, 100], [72, 99], [75, 103], [71, 106.5]] }],
  },
  // An eagle ray rests out of sight off the western beach and leaps once on each leg between its stops, beating its
  // wings in the air.
  {
    poses: ["ray", "ray_beat_up", "ray_beat_up", "ray_beat_down", "ray_beat_down"],
    motion: { speed: 3.2, arc: { height: 1.5, pitch: 0.35, frames: 12 } },
    zones: [{ center: [-67, 119], radius: 4.5, height: -0.5, stops: [[-69, 116], [-65, 117], [-64, 121], [-68, 122.5]] }],
  },
];

/**
 * Sea traffic for the overview (7d.4), batched with the fauna. A sailboat runs out and back along the south-east sea
 * that faces the overview camera, and a whale surfaces off the east coast: it spouts at the top of each rise and dives
 * flukes-up. Routes run outside the separate animal ranges, in water at least 6 m deep.
 */
export const seaTraffic: typeof faunaPopulations = [
  {
    poses: ["sailboat"],
    motion: { speed: 2.2 },
    // The western turn stays east of the surf break (islandDef.surf).
    zones: [{ center: [78, 111], radius: 50, height: -0.3, stops: [[118, 84], [84, 118], [70, 128], [84, 118]] }],
  },
  {
    poses: ["whale", "whale_rise", "whale_spout", "whale_dive"],
    motion: { speed: 1.5, arc: { height: 3, pitch: 0.18, frames: 40, phased: true } },
    zones: [{ center: [170, -5], radius: 21, height: -3.4, stops: [[172, 14], [168, -24]] }],
  },
];

export const bridge = {
  model: "bridge",
  position: [forestCrossing.center[0], 7.3, forestCrossing.center[1]],
} as const;

export type SiteProp = { model: string; x: number; z: number; yaw: number };

/**
 * The campsite flat at the end of the forest trail. Seen from the default view the van stands behind the fire on
 * the left, the tent on the right, and log seats ring the fire with the trail side left open.
 */
export const campsite = {
  props: [
    { model: "campfire", x: -88, z: 18, yaw: 0 },
    { model: "campervan", x: -94.6, z: 17.9, yaw: 0.12 },
    { model: "tent", x: -87.6, z: 12.4, yaw: -0.2 },
    { model: "log_seat", x: -89.75, z: 19.85, yaw: -Math.PI / 4 },
    { model: "log_seat", x: -85.6, z: 17.3, yaw: Math.PI / 2 },
    { model: "log_seat", x: -89.9, z: 15.9, yaw: Math.PI / 4 },
    { model: "camp_crates", x: -98.7, z: 19.4, yaw: 0.35 },
    { model: "camp_crates", x: -84.3, z: 12, yaw: -0.5 },
    { model: "meadow_flowers", x: -96.9, z: 21.9, yaw: 0.8 },
    { model: "meadow_flowers", x: -91.6, z: 25.6, yaw: 2.2 },
    { model: "meadow_flowers", x: -83.2, z: 15.3, yaw: 1.3 },
    { model: "meadow_flowers", x: -93.4, z: 12.7, yaw: 0.2 },
  ],
} as const satisfies { props: readonly SiteProp[] };

export const campsiteModels = [...new Set(campsite.props.map(({ model }) => model))];

/** 3 m rail fence segments end to end along a line, as `rail_fence` props. */
function fenceRun(points: readonly TerrainPoint[]): SiteProp[] {
  const segment = 3;
  return points.slice(1).flatMap(([x, z], index) => {
    const [fromX, fromZ] = points[index];
    const length = Math.hypot(x - fromX, z - fromZ);
    const count = Math.max(1, Math.round(length / segment));
    // The model runs along X; this turns X toward the next point.
    const yaw = Math.atan2(-(z - fromZ), x - fromX);
    return Array.from({ length: count }, (_, step) => {
      const t = (step + 0.5) / count;
      return { model: "rail_fence", x: fromX + (x - fromX) * t, z: fromZ + (z - fromZ) * t, yaw };
    });
  });
}

const knoll = (() => {
  const zone = islandDef.flattenZones.find(({ id }) => id === "lighthouse");
  if (!zone) throw new Error("The island needs the lighthouse flatten zone.");
  return zone;
})();

/**
 * Points 3 m apart (one fence segment) on the knoll's level top just inside its edge, between two bearings in
 * degrees (0 = east, 90 = south).
 */
function knollRim(from: number, to: number): TerrainPoint[] {
  const [cx, cz] = knoll.center;
  const [rx, rz] = knoll.radii;
  const at = (degrees: number): TerrainPoint => {
    const angle = degrees * Math.PI / 180;
    return [cx + rx * 0.97 * Math.cos(angle), cz + rz * 0.97 * Math.sin(angle)];
  };
  const points = [at(from)];
  for (let degrees = from; degrees <= to; degrees += 0.25) {
    const [lastX, lastZ] = points[points.length - 1];
    const [x, z] = at(degrees);
    if (Math.hypot(x - lastX, z - lastZ) >= 3) points.push([x, z]);
  }
  return points;
}

/**
 * The east headland knoll, reached by the steps from the headland trail. The lighthouse stands near the sea cliff
 * with its door turned to the path, the keeper's cottage faces the path to its west, and a fence runs along the
 * seaward rim.
 */
export const headland = {
  props: [
    { model: "lighthouse", x: 119.5, z: 1.2, yaw: -0.69 },
    { model: "keeper_house", x: 110.5, z: -0.8, yaw: 0.08 },
    { model: "meadow_flowers", x: 106.6, z: 2.6, yaw: 0.6 },
    { model: "meadow_flowers", x: 114.4, z: 2.2, yaw: 2.1 },
    { model: "meadow_flowers", x: 121.6, z: 7.6, yaw: 1.2 },
    ...fenceRun(knollRim(-70, 100)),
  ],
};

export const headlandModels = [...new Set(headland.props.map(({ model }) => model))];

/**
 * The easter eggs' props (10.8). The bottle lies above the tide line in the quiet cove by the river mouth, the troll's
 * sign stands on the east bank beside the bridge's footing, and the sandcastle sits at the east end of the main
 * beach, between the palms and the sea (owner). The lighthouse egg is the lighthouse itself.
 */
export const easterEggs = {
  props: [
    { model: "bottle", x: -30.2, z: 115.8, yaw: 2.4 },
    // Turned east, to walkers coming from the cabin, and toward the default diorama view.
    { model: "troll_sign", x: -16.6, z: 59.4, yaw: 0.9 },
    { model: "sandcastle", x: 23, z: 107, yaw: -0.3 },
  ],
} as const satisfies { props: readonly SiteProp[] };

export const easterEggModels = [...new Set(easterEggs.props.map(({ model }) => model))];

const landmarkPlants = [
  ["palm", beachX - 7.1, beachZ - 3.8, 1.03, -0.75],
  ["palm", beachX + 5.3, beachZ + 0.4, 0.81, 0.9],
  ["palm", beachX - 10.1, beachZ - 4.5, 0.76, 0.45],
  ["rock_round", beachX - 8.6, beachZ + 3.8, 1.05, 0.5],
  ["rock_round", beachX + 6.5, beachZ + 2.4, 0.78, 0.75],
  ["rock", beachX + 7, beachZ + 1.5, 0.9, 0.9],
  ["tree_broadleaf", 13.5, 45.3, 1.45, 0.8],
  ["tree_broadleaf_tall", 28.5, 42, 1.42, 1.2],
  ["tree_pine", 18.5, 40.4, 1.2, 0.5],
  ["bush", 15.6, 55.3, 1.18, 1.6],
  ["bush", 28.3, 52.3, 1.15, 2.4],
  ["bush", 29.8, 55.8, 0.9, 0.7],
  ["bush", 14.55, 53.8, 1.05, 1.1],
  ["grass_tuft", 16.4, 56.75, 1.25, 2.1],
  ["grass_tuft", 28.1, 54.45, 1.3, 0.4],
  ["rock_round", 15.3, 56.9, 0.89, 0.5],
  ["rock", 30.2, 47.8, 1.1, 0.9],
  // Campsite: trees frame the van and tent, bushes and tufts soften the open flat.
  ["tree_broadleaf_tall", -100.5, 13.5, 1.35, 0.4],
  ["tree_broadleaf", -96.5, 7.2, 1.25, 2.1],
  ["tree_pine", -81.5, 6.5, 1.15, 0.9],
  ["tree_broadleaf", -103.5, 26.8, 1.2, 1.3],
  ["bush", -98.6, 23.2, 1.05, 0.6],
  ["bush", -92.6, 13.6, 1.1, 2.6],
  ["bush", -82.2, 14.2, 0.95, 1.7],
  ["bush", -79.8, 21.8, 1.05, 0.3],
  ["grass_tuft", -96.6, 22.4, 1.2, 1.1],
  ["grass_tuft", -84.4, 23.8, 1.25, 2.7],
  ["grass_tuft", -90.2, 11.8, 1.1, 0.5],
  ["rock_round", -78.5, 18.2, 0.85, 1.4],
] as const satisfies readonly (readonly [ScatterModel, number, number, number, number])[];

export function placeLandmarkPlants(field: HeightField): ScatterPlacement[] {
  return landmarkPlants.map(([model, x, z, scale, yaw]) => ({
    model, x, y: field.surfaceHeightAt(x, z) - 0.08, z, scale, yaw, rank: 0,
  }));
}

const solidRadii: Partial<Record<ScatterModel, number>> = {
  palm: 0.3,
  tree_broadleaf: 0.32,
  tree_broadleaf_tall: 0.33,
  tree_pine: 0.26,
  tree_pine_spire: 0.25,
  rock: 0.88,
  rock_round: 0.71,
  rock_slab: 1.04,
};

export function scatterFootprints(placements: readonly ScatterPlacement[], density: number): Collider[] {
  return placements.flatMap(({ model, x, z, scale, rank }) => {
    const radius = solidRadii[model];
    return radius && rank < density ? [{ shape: "circle", x, z, radius: radius * scale }] : [];
  });
}

export function islandSpawn(field: HeightField, atCabin = false, start?: TerrainPoint): PlayerSpawn {
  const [x, z] = start ?? (atCabin ? [23.65, 58.2] : islandDef.beach.arrival);
  return { position: { x, y: islandGround(field)(x, z)?.height ?? field.surfaceHeightAt(x, z), z }, facing: Math.PI };
}

type Landmark = { pin: readonly [x: number, z: number, height: number]; start: TerrainPoint; look: TerrainPoint };

/**
 * The overview pins (7d.1, D103): where each pin floats, `height` metres above the ground, and where Explore starts
 * from it, facing `look` so the camera lands behind the player looking at the place.
 */
export const landmarks = {
  cabin: { pin: [cabin.position[0], cabin.position[2], 7.5], start: [23.65, 58.2], look: [cabin.position[0], cabin.position[2]] },
  beach: { pin: [beach.position[0], beach.position[1], 3.5], start: [beachX, beachZ], look: [beachX, beachZ - 1] },
  campsite: { pin: [-91, 16, 5.5], start: [-83.6, 19.5], look: [-88, 18] },
  lift: { pin: [-80, -17, 8], start: [-79.6, -12.8], look: [-80, -17] },
  lighthouse: { pin: [119.5, 1.2, 12.5], start: [110, 7.2], look: [119.5, 1.2] },
} satisfies Record<LandmarkId, Landmark>;

export function landmarkSpawn(field: HeightField, id: LandmarkId, at?: { x: number; z: number; facing: number }): PlayerSpawn {
  if (at) return { ...islandSpawn(field, false, [at.x, at.z]), facing: at.facing };
  const { start, look } = landmarks[id];
  return { ...islandSpawn(field, false, start), facing: Math.atan2(look[0] - start[0], look[1] - start[1]) };
}

export const islandRivers = createRivers(islandDef.rivers);

export function islandGround(field: HeightField) {
  const terrain = (x: number, z: number) => ({
    height: field.surfaceHeightAt(x, z), slope: field.slopeAt(x, z), water: islandRivers.surfaceAt(x, z),
  });
  const flights = trailFlights(islandDef.paths)
    .map((flight) => ({ flight, profile: stepProfile(flight, (x, z) => field.surfaceHeightAt(x, z)) }));
  return withCabinGround(cabin.position, withBridgeGround(bridge.position, withTrailSteps(flights, terrain)));
}

type Point3 = readonly [x: number, y: number, z: number];

/**
 * Where the island's small life lives (7b.10). Heights are above the ground or water beneath, except the raptor's,
 * which circles at a fixed height over the summit. The rest is chosen from the scatter and the terrain data.
 */
export const ambientLife = {
  summit: {
    // The prevailing wind over the summit (x, z), toward the southwest: clouds drift and snow slants along it.
    wind: [-0.6, 0.8],
    // Clouds around the upper horn, its tip above them and clear of the top station: bearing from the peak's centre
    // (0° south, 90° east), distance, height and width in metres.
    clouds: [[45, 8, 56, 22], [135, 12, 54, 20], [215, 9, 57, 24], [235, 13, 55, 18], [180, 16, 54, 20]],
    // Snow falls only from the clouds: flakes per cloud, spread over a disc of this fraction of its width.
    snow: { perCloud: 40, spread: 0.3 },
  },
  gulls: [{ at: [6, 112], height: 11 }, { at: [114, 14], height: 9 }],
  raptor: { height: 58 },
  flock: { from: [-180, 95], to: [180, -75], height: 38 },
  // Clear of the surf break's area, so none leaps through the surfer's waves.
  fish: [[80, 100], [-90, 96], [-64.5, 111.7], [119.9, 69.2], [-119.9, 69.2], [-141.5, 0]],
  // The campsite, and two grove edges along the forest trail.
  fireflies: [[-86, 25], [-16, 62], [-40, 50]],
  butterflies: 10,
  leaves: 14,
  dragonfliesPerRiver: 8,
} as const;

/** The small life's places in world space, for the ambient batch. */
export type AmbientPlaces = {
  summit: {
    wind: readonly [x: number, z: number];
    /**
     * Each cloud and the flakes falling from its base: a flake's ground point, its `drop` from the cloud base to
     * that ground, and its `reach` (0–1) out from the middle, so a shrinking cloud stops snowing at its edge first.
     */
    clouds: readonly {
      at: Point3;
      width: number;
      flakes: readonly { at: Point3; drop: number; reach: number }[];
    }[];
  };
  gulls: readonly Point3[];
  raptor: Point3;
  flock: { from: Point3; to: Point3 };
  fish: readonly Point3[];
  fireflies: readonly Point3[];
  butterflies: readonly Point3[];
  dragonflies: readonly Point3[];
  leaves: readonly Point3[];
  surf: readonly { at: Point3; radius: number }[];
};

/** The flat base of a summit cloud of `width` hanging at `height`: the cloud sprite is 0.28 of its width tall. */
export function cloudBase(height: number, width: number) {
  return height - width * 0.14;
}

function summitClouds(field: Pick<HeightField, "surfaceHeightAt">) {
  const [peakX, peakZ] = islandDef.peak.center;
  const { clouds, snow: { perCloud, spread } } = ambientLife.summit;
  return clouds.map(([bearing, distance, height, width]) => {
    const angle = bearing * Math.PI / 180;
    const [x, z] = [peakX + Math.sin(angle) * distance, peakZ + Math.cos(angle) * distance];
    const base = cloudBase(height, width);
    // Columns on a sunflower spiral fill the disc evenly; those that would start inside the horn are dropped.
    const flakes = Array.from({ length: perCloud }, (_, index) => {
      const reach = Math.sqrt((index + 0.5) / perCloud);
      const turn = index * 2.39996;
      const [fx, fz] = [x + Math.cos(turn) * reach * width * spread, z + Math.sin(turn) * reach * width * spread];
      const ground = field.surfaceHeightAt(fx, fz);
      return { at: [fx, ground, fz] as Point3, drop: base - ground, reach };
    }).filter(({ drop }) => drop > 2);
    return { at: [x, height, z] as Point3, width, flakes };
  });
}

export function ambientPlaces(field: Pick<HeightField, "surfaceHeightAt">, placements: readonly ScatterPlacement[]): AmbientPlaces {
  const ground = ([x, z]: readonly [number, number], above = 0): Point3 => [x, field.surfaceHeightAt(x, z) + above, z];
  const [peakX, peakZ] = islandDef.peak.center;
  const { from, to, height } = ambientLife.flock;
  // Placements are sorted by rank, so the first ones show on every tier.
  const pick = (filter: (placement: ScatterPlacement) => boolean, count: number) =>
    placements.filter(filter).slice(0, count);
  const [windX, windZ] = ambientLife.summit.wind;
  const windLength = Math.hypot(windX, windZ);
  return {
    summit: { wind: [windX / windLength, windZ / windLength], clouds: summitClouds(field) },
    // Over the sea, gulls keep their height above the water.
    gulls: ambientLife.gulls.map(({ at: [x, z], height: above }): Point3 =>
      [x, Math.max(field.surfaceHeightAt(x, z), 0) + above, z]),
    raptor: [peakX, ambientLife.raptor.height, peakZ],
    flock: { from: [from[0], height, from[1]], to: [to[0], height, to[1]] },
    fish: [
      ...ambientLife.fish.map(([x, z]): Point3 => [x, 0, z]),
      // One in each plunge pool, a few metres below the fall.
      ...islandRivers.falls.map(({ x, z, surface, flow }): Point3 => [x + flow[0] * 3, surface, z + flow[1] * 3]),
    ],
    fireflies: ambientLife.fireflies.map((at) => ground(at)),
    butterflies: pick(({ model }) => model === "meadow_flowers", ambientLife.butterflies).map(({ x, y, z }) => [x, y + 0.9, z]),
    leaves: pick(({ model, x, z }) => model.startsWith("tree_broadleaf") && groveAt(islandDef.seed, x, z) >= groves.grove,
      ambientLife.leaves).map(({ x, y, z }) => [x, y, z]),
    dragonflies: islandDef.rivers.flatMap((river) => {
      const calm = riverStations(river, 2).filter(({ fall, surface }) => fall <= waterfallSlope && surface > 1);
      return Array.from({ length: ambientLife.dragonfliesPerRiver }, (_, index): Point3 => {
        const { x, z, surface } = calm[Math.floor((index + 0.5) / ambientLife.dragonfliesPerRiver * calm.length)];
        return [x, surface, z];
      });
    }),
    surf: seaStacks(islandDef).map(({ x, z, radius }) => ({ at: [x, 0, z], radius })),
  };
}
