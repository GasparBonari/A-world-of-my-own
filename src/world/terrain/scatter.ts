import { createColliderIndex, type Collider } from "../collision/colliders";
import { colliderPenetration } from "../collision/resolve";
import { cragStrength, latticeValue, valueNoise, type HeightField } from "./heightField";
import type { IslandDefinition } from "./islandDef";
import { pathSegments } from "./paths";
import { createRivers } from "./river";

// Footprint includes the canopy or the full rock cluster. Support describes
// the part of its base that needs to meet the terrain.
export const scatterModels = {
  palm: { footprint: 3.8, support: 0.28, wind: 1, shadows: true },
  tree_broadleaf: { footprint: 2.45, support: 0.27, wind: 0.85, shadows: true },
  tree_broadleaf_tall: { footprint: 2.4, support: 0.27, wind: 0.85, shadows: true },
  tree_pine: { footprint: 2.05, support: 0.24, wind: 0.65, shadows: true },
  tree_pine_spire: { footprint: 1.5, support: 0.24, wind: 0.65, shadows: true },
  bush: { footprint: 1.1, support: 0.46, wind: 1.2, shadows: false },
  grass_tuft: { footprint: 0.6, support: 0.13, wind: 2.4, shadows: false },
  // Planted only along river banks (riverBanks.ts).
  reed_clump: { footprint: 0.75, support: 0.18, wind: 1.8, shadows: false },
  // Planted only along trail verges (pathEdges.ts) until the meadows get theirs.
  meadow_flowers: { footprint: 0.55, support: 0.15, wind: 1.6, shadows: false },
  bush_flowers_red: { footprint: 1.1, support: 0.46, wind: 1.2, shadows: false },
  bush_flowers_gold: { footprint: 1.1, support: 0.46, wind: 1.2, shadows: false },
  rock: { footprint: 1.55, support: 0.63, wind: 0, shadows: false },
  rock_round: { footprint: 1.15, support: 0.63, wind: 0, shadows: false },
  rock_slab: { footprint: 1.65, support: 0.70, wind: 0, shadows: false },
};

export type ScatterModel = keyof typeof scatterModels;
export type ScatterPlacement = {
  model: ScatterModel;
  x: number;
  y: number;
  z: number;
  scale: number;
  /** Extra vertical scale: tall crags and squat drifts from the boulder models, and dwarf pines. */
  stretch?: number;
  yaw: number;
  rank: number;
};

type Point3 = { x: number; y: number; z: number };

export function beyondScatterFog(
  centre: Point3, radius: number, camera: Point3, forward: Point3, fogFar: number,
): boolean {
  const depth = (centre.x - camera.x) * forward.x + (centre.y - camera.y) * forward.y
    + (centre.z - camera.z) * forward.z;
  return depth - radius >= fogFar;
}

type Site = {
  height: number; up: number; southness: number; patch: number; roll: number; variant: number;
  /** Height above the peak's snow line. */
  snow: number;
  /** Strength of the peak's cliff bands at this height (0–1). */
  crag: number;
  /** The grove mask (`groveAt`): above `groves.grove` in a grove, below `groves.clearing` in a meadow. */
  grove: number;
  /** Clumps flower patches within the meadows (−1–1). */
  flowers: number;
};
type Choice = {
  model: ScatterModel; size: number; chance: number; stretch?: number;
  /** Pile a snow drift against the uphill side. */
  drift?: boolean;
  /** Ranks start here, so tiers below it keep none of this layer. */
  rankFrom?: number;
};
type Layer = { spacing: number; seed: number; choose(site: Site): Choice | undefined };

/** Groves and clearings: two octaves of low-frequency noise, high in the groves and low in the meadows. */
export const groves = { wavelength: 28, grove: 0.22, clearing: -0.12 } as const;

export function groveAt(seed: number, x: number, z: number) {
  const { wavelength } = groves;
  return 0.75 * valueNoise(seed ^ 0x6a0e, x / wavelength, z / wavelength)
    + 0.25 * valueNoise(seed ^ 0x51c3, x / (wavelength * 0.4), z / (wavelength * 0.4));
}

/** Trees crowd together in the groves and thin out in the meadows. */
function groveThinning(grove: number) {
  return grove >= groves.grove ? 1.3 : grove <= groves.clearing ? 0.12 : 0.7;
}

const isTree = (model: ScatterModel) => model === "palm" || model.startsWith("tree_");
/** Trunks keep at least this share of their two canopy radii apart, so grove canopies touch but never merge. */
const trunkSpacing = 0.5;

/** Pines grow to just above the mean snow line, where the shader dusts them. */
const pineLimit = 2;
/** Within this many metres below the snow line, pines are smaller and hold steeper ground. */
const alpineBand = 10;
/** Loose rocks lie on the mountain's broken slopes from here, where the terrain shader starts its scree. */
const screeFrom = 12;
/** Boulders and dwarf pines grow from here to the snow line. */
const alpineFrom = 18;
/**
 * Snow drifts pile against boulders within this many metres below the snow line, above the highest line where the
 * scatter shader dusts rocks, so every drift reads white.
 */
export const driftBand = 5;
/** A drift is a squat boulder: the scatter shader whitens its upward faces above the dusting line. */
const drift = { model: "rock_round", size: 0.95, stretch: 0.4 } as const;

const layers: readonly Layer[] = [
  {
    spacing: 11.7, seed: 163,
    choose({ height, up, southness, patch, variant, snow, grove }) {
      // Pines also hold the steeper ledges of the peak.
      if (up < (height > 16.5 ? 0.8 : 0.88)) return;
      if (southness > 0.78 && height >= 1.3 && height < 8.5) {
        return { model: "palm", size: 1.12, chance: 0.65 + patch * 0.24 };
      }
      if (height >= 6.7 && snow < pineLimit) {
        if (height > 16.5 + patch * 4.5) {
          const alpine = snow > -alpineBand;
          return {
            model: variant < 0.7 ? "tree_pine_spire" : "tree_pine",
            size: alpine ? 0.91 : 1.21,
            chance: alpine ? 0.62 + patch * 0.28 : (0.86 + patch * 0.28) * Math.max(groveThinning(grove), 0.4),
          };
        }
        return {
          model: variant < 0.56 ? "tree_broadleaf_tall" : "tree_broadleaf",
          size: 1.47,
          chance: (0.68 + patch * 0.56) * groveThinning(grove),
        };
      }
    },
  },
  {
    spacing: 6.5, seed: 271,
    choose({ height, up, southness, patch, roll, grove }) {
      if (up < 0.89 || height < (southness > 0.78 ? 2.2 : 6.4) || height >= 29) return;
      // Bushes and ferns fill the groves' understory; the meadows stay open grass.
      if (grove >= groves.grove) {
        return roll < 0.5
          ? { model: "bush", size: 1.15, chance: 0.82 }
          : { model: "grass_tuft", size: 1.45, chance: 0.82 };
      }
      if (grove <= groves.clearing) return { model: "grass_tuft", size: 1.2, chance: 0.32 + patch * 0.2 };
      return roll < 0.23 + patch * 0.14
        ? { model: "bush", size: 1.1, chance: 0.48 + patch * 0.3 }
        : { model: "grass_tuft", size: 1.28, chance: 0.47 + patch * 0.28 };
    },
  },
  {
    // Grove infill: a denser grid of trees only inside the groves. Low keeps none of it.
    spacing: 5.4, seed: 821,
    choose({ height, up, variant, snow, grove }) {
      if (grove < groves.grove || up < 0.88 || height < 6.7 || snow > -alpineBand) return;
      const chance = 0.5 + (grove - groves.grove) * 1.6;
      if (height > 16.5) return { model: variant < 0.7 ? "tree_pine_spire" : "tree_pine", size: 1.1, chance, rankFrom: 0.4 };
      return { model: variant < 0.5 ? "tree_broadleaf_tall" : "tree_broadleaf", size: 1.32, chance, rankFrom: 0.4 };
    },
  },
  {
    // Flower patches in the meadows, clumped by their own noise.
    spacing: 3.4, seed: 853,
    choose({ height, up, southness, roll, grove, flowers }) {
      if (grove > groves.clearing + 0.06 || up < 0.9 || height < 2.2 || height > 16 || flowers < 0.3) return;
      if (southness > 0.78 && height < 4.5) return;
      return { model: "meadow_flowers", size: 0.95 + roll * 0.3, chance: 0.6 };
    },
  },
  {
    // The back of the beach: a thicker line of palms, with flowering bushes toward the shore.
    spacing: 5.2, seed: 907,
    choose({ height, up, southness, roll, variant }) {
      if (southness < 0.8 || up < 0.9 || height < 1.8 || height > 7) return;
      if (height < 5.5 && roll < 0.45) return { model: "palm", size: 1 + variant * 0.15, chance: 0.6 };
      if (height >= 2.4) return { model: variant < 0.5 ? "bush_flowers_red" : "bush_flowers_gold", size: 1, chance: 0.5 };
    },
  },
  {
    // A second, offset grid thickens the pines between the forest and the snow.
    spacing: 8.3, seed: 587,
    choose({ height, up, patch, variant, snow }) {
      const alpine = snow > -alpineBand;
      if (up < (alpine ? 0.7 : 0.8) || height < 19 || snow >= pineLimit) return;
      return {
        model: variant < 0.8 ? "tree_pine_spire" : "tree_pine",
        size: alpine ? 0.86 : 1.05,
        chance: (alpine ? 0.62 : 0.38) + patch * 0.3,
      };
    },
  },
  {
    // Crags: tall boulders where the cliff bands break the slope, and outcrops through the snow.
    spacing: 7.5, seed: 619,
    choose({ up, patch, variant, roll, crag, snow }) {
      // The horn itself stays a clean snow cone.
      if ((crag < 0.3 && snow < -4) || snow > 6 || up > 0.93 || up < 0.5) return;
      return {
        model: variant < 0.55 ? "rock_slab" : "rock",
        size: 2.1 + roll * 1.3,
        stretch: 1.5 + variant * 0.9,
        chance: 0.6 + patch * 0.3,
      };
    },
  },
  {
    // Scree: loose rocks strewn over the mountain's broken slopes under the risers.
    spacing: 2.6, seed: 739,
    choose({ height, up, patch, roll, variant, snow }) {
      if (height < screeFrom || snow >= 0 || up < 0.62 || up >= 0.84) return;
      return { model: variant < 0.7 ? "rock_round" : "rock", size: 0.5 + roll * 0.45, chance: 0.55 + patch * 0.3 };
    },
  },
  {
    // Alpine ground: boulders with snow drifted against them near the line, and squat dwarf pines and tufts that
    // cling to the turf and the scree alike.
    spacing: 4.2, seed: 733,
    choose({ height, up, patch, roll, variant, snow }) {
      if (height < screeFrom || snow >= 0 || up < 0.62) return;
      const turf = up >= 0.84;
      if (height >= alpineFrom) {
        // Just under the snow line, boulders with drifts take over from the pines.
        const drifted = snow > -driftBand;
        if (roll < (drifted ? 0.65 : turf ? 0.3 : 0.15)) {
          return {
            model: variant < 0.5 ? "rock" : "rock_round", size: 1.05 + variant * 0.55,
            chance: 0.5 + patch * 0.3, drift: drifted,
          };
        }
        if (snow < -2 && roll < 0.8) {
          return {
            model: "tree_pine", size: 0.5 + variant * 0.14, stretch: 0.72,
            chance: (turf ? 0.55 : 0.35) + patch * 0.35,
          };
        }
      }
      if (height < 29) return { model: "grass_tuft", size: 1.1, chance: 0.45 + patch * 0.3 };
    },
  },
  {
    spacing: 6.8, seed: 463,
    choose({ height, up, southness, patch, variant }) {
      if (height < -1.65 || height > 38 || up < 0.46) return;
      const coast = height < 7 && (southness < 0.8 || height < 0.2 || up < 0.94);
      const exposed = height > 29 || up < 0.89;
      return {
        model: variant < 0.24 ? "rock" : variant < 0.66 ? "rock_round" : "rock_slab",
        size: coast ? 2.15 : 1.12,
        chance: coast ? 0.79 + patch * 0.22 : exposed ? 0.38 + patch * 0.26 : 0.071,
      };
    },
  },
];

export function buildScatter(
  definition: IslandDefinition,
  field: Pick<HeightField, "surfaceHeightAt" | "normalAt">,
  colliders: readonly Collider[] = [],
): ScatterPlacement[] {
  const { gridRadius, seed, flattenZones, peak } = definition;
  const trails = pathSegments(definition.paths, 0);
  const rivers = createRivers(definition.rivers);
  const nearby = createColliderIndex(colliders);
  const placements: ScatterPlacement[] = [];

  const radiusOf = (model: ScatterModel, scale: number) => scatterModels[model].footprint * scale + (scatterModels[model].wind ? 0.23 : 0);

  /** Trails, rivers and flats: the island's own data, decided before any supplied collider. */
  function fitsGround(model: ScatterModel, x: number, z: number, scale: number) {
    const radius = radiusOf(model, scale);
    if (trails.some((trail) => trail.distanceAt(x, z) < radius + 0.18)) return false;
    // Canopies may overhang the water, but every base stays above the bank top.
    const river = rivers.sample(x, z);
    const support = scatterModels[model].support * scale;
    if (river && river.distance < river.width / 2 + river.river.bank + Math.max(support, radius / 2)) return false;
    return !flattenZones.some(({ center, radii }) =>
      Math.hypot((x - center[0]) / radii[0], (z - center[1]) / radii[1]) < 1 + radius / Math.min(...radii));
  }

  function clearOfColliders(model: ScatterModel, x: number, z: number, scale: number) {
    const radius = radiusOf(model, scale);
    return !(colliders.length && Array.from(nearby({ x, z }, radius))
      .some((collider) => colliderPenetration({ x, z }, radius, collider)));
  }

  const fits = (model: ScatterModel, x: number, z: number, scale: number) =>
    fitsGround(model, x, z, scale) && clearOfColliders(model, x, z, scale);

  // Every tree that fits the ground claims its trunk spacing, even one a collider later removes, so supplied
  // colliders never let a different tree in.
  const trunkCell = 8;
  const trunks = new Map<string, { x: number; z: number; canopy: number }[]>();
  function spaced(model: ScatterModel, x: number, z: number, scale: number) {
    if (!isTree(model)) return true;
    const canopy = scatterModels[model].footprint * scale;
    const [col, row] = [Math.floor(x / trunkCell), Math.floor(z / trunkCell)];
    for (let dz = -1; dz <= 1; dz++) {
      for (let dx = -1; dx <= 1; dx++) {
        for (const other of trunks.get(`${col + dx},${row + dz}`) ?? []) {
          if (Math.hypot(other.x - x, other.z - z) < trunkSpacing * (canopy + other.canopy)) return false;
        }
      }
    }
    const key = `${col},${row}`;
    trunks.set(key, [...trunks.get(key) ?? [], { x, z, canopy }]);
    return true;
  }

  /** Sinks the base to the lowest ground under its support, so no edge floats on a slope. */
  function seat(model: ScatterModel, x: number, z: number, scale: number) {
    const base = scatterModels[model].support * scale;
    return Math.min(field.surfaceHeightAt(x, z), field.surfaceHeightAt(x - base, z), field.surfaceHeightAt(x + base, z),
      field.surfaceHeightAt(x, z - base), field.surfaceHeightAt(x, z + base)) - 0.045;
  }

  for (const layer of layers) {
    const cells = Math.floor(2 * gridRadius / layer.spacing);
    for (let row = 0; row < cells; row++) {
      for (let col = 0; col < cells; col++) {
        const signed = (lane: number) => latticeValue(seed ^ layer.seed ^ Math.imul(lane, 0x27d4eb2d), col, row);
        const unit = (lane: number) => signed(lane) * 0.5 + 0.5;
        const x = (col - (cells - 1) / 2 + signed(1) * 0.36) * layer.spacing;
        const z = (row - (cells - 1) / 2 + signed(2) * 0.36) * layer.spacing;
        const height = field.surfaceHeightAt(x, z);
        const choice = layer.choose({
          height, up: field.normalAt(x, z).y, southness: z / Math.max(Math.hypot(x, z), 1),
          patch: valueNoise(seed ^ layer.seed, x / 21, z / 21),
          roll: unit(3), variant: unit(4),
          snow: height - peak.snowLine, crag: cragStrength(definition, x, z, height),
          grove: groveAt(seed, x, z), flowers: valueNoise(seed ^ 0x853f, x / 10, z / 10),
        });
        if (!choice || unit(5) >= choice.chance) continue;

        const scale = choice.size * (1 + signed(6) * 0.28);
        if (!fitsGround(choice.model, x, z, scale) || !spaced(choice.model, x, z, scale)) continue;
        if (!clearOfColliders(choice.model, x, z, scale)) continue;
        const { rankFrom = 0 } = choice;
        const rank = rankFrom + (1 - rankFrom) * unit(8);
        placements.push({
          model: choice.model, x, y: seat(choice.model, x, z, scale), z, scale,
          ...(choice.stretch && { stretch: choice.stretch }), yaw: unit(7) * Math.PI * 2, rank,
        });
        if (!choice.drift) continue;
        // Wind piles snow against the uphill face, so the drift leans on the boulder from above.
        const driftScale = drift.size * scale;
        // Overlap the two bases by half the drift's, so the snow buries the boulder's foot.
        const reach = scatterModels[choice.model].support * scale + scatterModels[drift.model].support * driftScale * 0.5;
        // The slope across the drift's reach, not one triangle's normal, picks the uphill side.
        const east = field.surfaceHeightAt(x + reach, z) - field.surfaceHeightAt(x - reach, z);
        const south = field.surfaceHeightAt(x, z + reach) - field.surfaceHeightAt(x, z - reach);
        const rise = Math.hypot(east, south);
        if (rise < 0.05) continue;
        const driftX = x + east / rise * reach;
        const driftZ = z + south / rise * reach;
        if (!fits(drift.model, driftX, driftZ, driftScale)) continue;
        placements.push({
          model: drift.model, x: driftX, y: seat(drift.model, driftX, driftZ, driftScale), z: driftZ, scale: driftScale,
          stretch: drift.stretch, yaw: unit(9) * Math.PI * 2, rank,
        });
      }
    }
  }

  // Each render batch can draw a prefix of this order on the lower tiers.
  return placements.sort((a, b) => a.rank - b.rank);
}
