import type { AtlasFace, Point3 } from "../materials/atlasGeometry";
import type { SampleGround } from "../player/controller";

// The two front vertices on each ring leave room for the footpath and divide
// the beach into banks. The remaining shore is a steep, broken rock shelf.
const plateau: readonly Point3[] = [
  [1.2, 1.65, 6.8], [2.85, 1.65, 6.5], [6.8, 1.65, 6.0], [8.2, 1.65, 2.4],
  [8.3, 1.65, -1.3], [6.3, 1.65, -6.4], [3.7, 1.65, -7.8], [0.2, 1.65, -8.7],
  [-3.6, 1.65, -8.8], [-7.3, 1.65, -7.4], [-8.7, 1.65, -4.8], [-8.6, 1.65, -1.5],
  [-8.0, 1.65, 2.5], [-6.6, 1.65, 5.2], [-3.75, 1.65, 6.5], [-0.9, 1.65, 6.8],
];
const grassEdge: readonly Point3[] = [
  [0.9, 1.29, 8.3], [2.55, 1.29, 8.05], [8.2, 1.52, 8.1], [10.3, 2.2, 3.9],
  [11.4, 2.45, -1.6], [9.4, 2.75, -8.3], [5.1, 3.3, -10.2], [-0.2, 3.4, -11.2],
  [-4.6, 4.1, -11.1], [-9.2, 3.6, -9.5], [-11.1, 2.95, -6.7], [-11.3, 2.4, -1.7],
  [-11.2, 2.25, 3.3], [-9.0, 1.74, 6.55], [-4.4, 1.47, 8.45], [-0.4, 1.32, 8.5],
];
const bank: readonly Point3[] = [
  [1.35, 0.63, 10.1], [3.0, 0.63, 9.85], [9.0, 0.76, 9.75], [12.4, 0.82, 5.55],
  [13.1, 0.75, -0.75], [11.35, 1.06, -9.0], [6.25, 1.36, -12.3], [0.1, 0.82, -13.1],
  [-5.4, 1.62, -13.3], [-11.1, 1.25, -10.45], [-13.1, 0.9, -7.6], [-13.4, 0.6, -1.0],
  [-12.9, 1.02, 4.0], [-9.9, 0.82, 8.1], [-5.7, 0.51, 10.4], [-0.4, 0.63, 10.65],
];
const shoreline: readonly Point3[] = [
  [1.9, 0, 13.95], [3.6, 0, 13.65], [9.8, 0, 11.6], [13.6, 0, 6.15],
  [14.5, 0, -0.3], [12.75, 0, -9.35], [7.05, 0, -13.8], [0.4, 0, -14.65],
  [-6.2, 0, -14.7], [-12.25, 0, -11.65], [-14.45, 0, -8.15], [-14.6, 0, -1.2],
  [-14.15, 0, 4.9], [-11.45, 0, 9.4], [-6.05, 0, 12.6], [-0.7, 0, 14.3],
];

const center: Point3 = [0, 1.65, 0];
const clearing = plateau.map(([x, y, z], index): Point3 => {
  if (index === 0) return [1.13, y, 3.32];
  if (index === 1) return [2.48, y, 3.32];
  return [x * 0.54, y, z * 0.54];
});

const partsPerEdge = 3;

function isBeach(edge: number) {
  return edge <= 1 || edge >= 13;
}

function subdivide(ring: readonly Point3[], roughness: number) {
  return ring.flatMap(([x, y, z], edge): Point3[] => {
    const [nextX, nextY, nextZ] = ring[(edge + 1) % ring.length];
    return Array.from({ length: partsPerEdge }, (_, part): Point3 => {
      const t = part / partsPerEdge;
      const offset = part && edge ? (((edge * 5 + part * 7) % 9) - 4) * roughness : 0;
      return [
        (x + (nextX - x) * t) * (1 + offset * 0.065),
        y + (nextY - y) * t + (y === 0 ? 0 : offset),
        (z + (nextZ - z) * t) * (1 + offset * 0.065),
      ];
    });
  });
}

function addRing(inner: readonly Point3[], outer: readonly Point3[], colors: readonly AtlasFace["cell"][]) {
  return inner.flatMap((point, index): AtlasFace[] => {
    const next = (index + 1) % inner.length;
    return [
      { points: [point, outer[index], outer[next]], cell: colors[index * 2] },
      { points: [point, outer[next], inner[next]], cell: colors[index * 2 + 1] },
    ];
  });
}

const cliffs = ["tile_cliff_lit", "tile_cliff", "tile_cliff", "tile_cliff_lit", "tile_cliff", "tile_cliff_lit", "tile_cliff", "tile_cliff"] as const;
const field = subdivide(plateau, 0);
const meadow = subdivide(grassEdge, 0.045);
const shelf = subdivide(bank, 0.16);
export const shore = subdivide(shoreline, 0.1);
const rocks = meadow.map(([x, y, z], index): Point3 => {
  const [bankX, bankY, bankZ] = shelf[index];
  const edge = Math.floor(index / partsPerEdge);
  const reach = isBeach(edge) ? 0.42 : 0.38 + (index * 7 % 13) * 0.023;
  const ledge = isBeach(edge) ? 0 : ((index * 11 % 19) - 5) * 0.047;
  return [x + (bankX - x) * reach, y + (bankY - y) * reach + ledge, z + (bankZ - z) * reach];
});

export const terrainFaces: readonly AtlasFace[] = [
  ...clearing.map((point, index): AtlasFace => ({
    points: [center, point, clearing[(index + 1) % clearing.length]], cell: "tile_grass",
  })),
  ...addRing(clearing, plateau, plateau.flatMap((_, index) => {
    const cell = index === 0 ? "tile_path_dirt" : "tile_grass";
    return [cell, cell];
  })),
  ...addRing(field, meadow, meadow.flatMap((_, index) => {
    if (index < partsPerEdge) return ["tile_path_dirt", "tile_path_dirt"];
    const edge = Math.floor(index / partsPerEdge);
    const cell = edge % 4 === 3 ? "tile_grass_shade" : "tile_grass";
    return [cell, cell];
  })),
  ...addRing(meadow, rocks, meadow.flatMap((_, index) => {
    const edge = Math.floor(index / partsPerEdge);
    if (edge === 0) return ["tile_path_dirt", "tile_path_dirt"];
    if (isBeach(edge)) return ["tile_sand", "tile_sand"];
    return [cliffs[index % cliffs.length], cliffs[(index + 3) % cliffs.length]];
  })),
  ...addRing(rocks, shelf, shelf.flatMap((_, index) => {
    const edge = Math.floor(index / partsPerEdge);
    if (edge === 0) return ["tile_path_dirt", "tile_path_dirt"];
    if (isBeach(edge)) return ["tile_sand", "tile_sand"];
    return [cliffs[(index + 1) % cliffs.length], cliffs[(index + 2) % cliffs.length]];
  })),
  ...addRing(shelf, shore, shelf.flatMap((_, index) => {
    const edge = Math.floor(index / partsPerEdge);
    if (isBeach(edge)) return ["tile_sand", "tile_sand"];
    return [cliffs[(index + 2) % cliffs.length], "tile_cliff"];
  })),
];

const groundTriangles = terrainFaces.map(({ points }) => {
  const [[ax, ay, az], [bx, by, bz], [cx, cy, cz]] = points;
  const area = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
  const riseX = (ay - cy) * (bz - cz) + (by - cy) * (cz - az);
  const riseZ = (ay - cy) * (cx - bx) + (by - cy) * (ax - cx);
  return { points, area, slope: Math.atan2(Math.hypot(riseX, riseZ), Math.abs(area)) };
});

export const sampleDioramaGround: SampleGround = (x, z) => {
  for (const { points: [[ax, ay, az], [bx, by, bz], [cx, cy, cz]], area, slope } of groundTriangles) {
    const a = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / area;
    const b = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / area;
    const c = 1 - a - b;
    if (a >= -1e-8 && b >= -1e-8 && c >= -1e-8) return { height: a * ay + b * by + c * cy, slope };
  }
};

export function dioramaHeight(x: number, z: number) {
  return sampleDioramaGround(x, z)?.height ?? 0;
}
