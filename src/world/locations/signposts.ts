import type { IslandDefinition, TerrainPoint } from "../terrain/islandDef";

/** A signpost model: its place, and one board angle per trail, in degrees about +Y from +X. */
export type SignpostLayout = { name: string; at: TerrainPoint; angles: readonly number[] };

/** How far along a trail its board aims, so a short first segment doesn't skew it. */
const aim = 6;

/** Each signpost's boards point along their trails, away from the trail's end nearest the post. */
export function signpostLayout({ signposts, paths }: IslandDefinition): SignpostLayout[] {
  return signposts.map(({ at, trails }, index) => ({
    name: `signpost_${index}`,
    at,
    angles: trails.map((id) => {
      const trail = paths.find((path) => path.id === id);
      if (!trail) throw new Error(`Signpost ${index} names a missing trail: ${id}`);
      const near = (point: TerrainPoint) => Math.hypot(point[0] - at[0], point[1] - at[1]);
      const points = near(trail.points[0]) <= near(trail.points[trail.points.length - 1])
        ? trail.points : [...trail.points].reverse();
      const [x, z] = pointAlong(points, aim);
      const [fromX, fromZ] = points[0];
      return Math.atan2(-(z - fromZ), x - fromX) * 180 / Math.PI;
    }),
  }));
}

function pointAlong(points: readonly TerrainPoint[], distance: number): TerrainPoint {
  let remaining = distance;
  for (let index = 1; index < points.length; index++) {
    const [fromX, fromZ] = points[index - 1];
    const [toX, toZ] = points[index];
    const length = Math.hypot(toX - fromX, toZ - fromZ);
    if (remaining <= length) return [fromX + (toX - fromX) * remaining / length, fromZ + (toZ - fromZ) * remaining / length];
    remaining -= length;
  }
  return points[points.length - 1];
}
