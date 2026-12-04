export type TerrainPoint = readonly [x: number, z: number];

export type FlattenZone = {
  id: string;
  label: string;
  center: TerrainPoint;
  radii: TerrainPoint;
  height: number;
  blend: number;
};

export type IslandPath = {
  id: string;
  width: number;
  points: readonly TerrainPoint[];
};

export type IslandDefinition = {
  seed: number;
  gridRadius: number;
  spacing: number;
  coast: {
    radii: readonly number[];
    noise: number;
  };
  peak: { center: TerrainPoint; radii: TerrainPoint; height: number };
  beach: { southness: TerrainPoint; width: number; arrival: TerrainPoint };
  flattenZones: readonly FlattenZone[];
  paths: readonly IslandPath[];
};

const beachArrival = [12, 108] as const;
const cabinTrailhead = [22, 62] as const;

export const islandDef = {
  seed: 2719,
  gridRadius: 160,
  spacing: 2,
  coast: {
    // Equally spaced headings beginning at east (+X), turning toward south (+Z).
    radii: [140, 123, 108, 121, 119, 124, 132, 133, 119, 115, 109, 117],
    noise: 8,
  },
  peak: { center: [-46, -50], radii: [88, 85], height: 45 },
  beach: { southness: [0.72, 0.92], width: 18, arrival: beachArrival },
  flattenZones: [
    { id: "cabin", label: "Cabin plateau", center: [22, 50], radii: [15, 13], height: 7, blend: 14 },
    { id: "campsite", label: "Campsite flat", center: [-86, 20], radii: [16, 13], height: 10, blend: 14 },
    { id: "lighthouse", label: "East headland", center: [104, 8], radii: [13, 11], height: 12, blend: 12 },
  ],
  paths: [
    { id: "beach", width: 3, points: [beachArrival, [7, 96], [14, 81], [23, 73], cabinTrailhead] },
    { id: "porch", width: 1.85, points: [cabinTrailhead, [23.65, 55.65]] },
    { id: "forest", width: 2.5, points: [cabinTrailhead, [-6, 59], [-32, 54], [-52, 45], [-73, 34], [-86, 20]] },
    { id: "headland", width: 2.5, points: [cabinTrailhead, [48, 57], [69, 43], [83, 27], [94, 18], [104, 8]] },
  ],
} as const satisfies IslandDefinition;
