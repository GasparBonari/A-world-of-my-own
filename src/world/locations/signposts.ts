import type { IslandDefinition, TerrainPoint } from "../terrain/islandDef";

/** A signpost model: its place, and per board the angle in degrees about +Y from +X, its label and its reach. */
export type SignpostLayout = {
  name: string;
  at: TerrainPoint;
  boards: readonly { angle: number; label: string; reach: number }[];
};

/** How far along a trail its board aims, so a short first segment doesn't skew it. */
const aim = 6;

/**
 * Board lettering (7d.11): capitals in a pixel font five texels tall, one texel per sixteenth of a metre, so the
 * names keep the world's texel grid. Glyphs are three texels wide except these; art/models/signpost.ts draws them.
 */
export const letterTexel = 1 / 16;
const glyphWidths: Partial<Record<string, number>> = { I: 1, M: 5, N: 4, " ": 2 };
/** A label's width in texels, with a texel between letters. */
export const labelWidth = (label: string) =>
  [...label.toUpperCase()].reduce((width, glyph) => width + (glyphWidths[glyph] ?? 3) + 1, -1);
/** The lettering starts this far from the post's centre, clear of the post. */
export const boardTextStart = 0.15;
/** Half a board's height: the five rows of letters and a texel above and below, with a half-texel rim. */
export const boardHalfHeight = 3.5 * letterTexel;
/** From the post's centre to the arrow's point: the lettering, a texel of margin and the point. */
export const boardReach = (label: string) => boardTextStart + (labelWidth(label) + 1) * letterTexel + boardHalfHeight;

/** Each signpost's boards point along their trails, away from the trail's end nearest the post. */
export function signpostLayout({ signposts, paths }: IslandDefinition): SignpostLayout[] {
  return signposts.map(({ at, boards }, index) => ({
    name: `signpost_${index}`,
    at,
    boards: boards.map(({ trail: id, label }) => {
      const trail = paths.find((path) => path.id === id);
      if (!trail) throw new Error(`Signpost ${index} names a missing trail: ${id}`);
      const near = (point: TerrainPoint) => Math.hypot(point[0] - at[0], point[1] - at[1]);
      const points = near(trail.points[0]) <= near(trail.points[trail.points.length - 1])
        ? trail.points : [...trail.points].reverse();
      const [x, z] = pointAlong(points, aim);
      const [fromX, fromZ] = points[0];
      return { angle: Math.atan2(-(z - fromZ), x - fromX) * 180 / Math.PI, label, reach: boardReach(label) };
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
