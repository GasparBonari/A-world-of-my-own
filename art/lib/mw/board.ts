import { mesh } from "./geometry";
import type { ModelNode, Vec3 } from "./nodes";
import type { Swatch } from "./swatches";

// Each pair gives a height fraction and rail half-width in metres, from tail to nose.
const outlines = {
  shortboard: [
    [0, 0.106], [0.018, 0.14], [0.046, 0.171], [0.1, 0.2], [0.23, 0.237],
    [0.37, 0.266], [0.47, 0.275], [0.55, 0.268], [0.66, 0.238], [0.77, 0.183],
    [0.86, 0.125], [0.93, 0.074], [0.98, 0.03], [1, 0.01],
  ],
  midlength: [
    [0, 0.025], [0.014, 0.09], [0.045, 0.15], [0.095, 0.203], [0.2, 0.255],
    [0.37, 0.288], [0.55, 0.301], [0.68, 0.291], [0.79, 0.258], [0.88, 0.213],
    [0.94, 0.165], [0.98, 0.1], [1, 0.023],
  ],
  snowboard: [
    [0, 0.035], [0.015, 0.109], [0.038, 0.169], [0.07, 0.21], [0.11, 0.227],
    [0.18, 0.222], [0.28, 0.205], [0.37, 0.19], [0.46, 0.183], [0.55, 0.183],
    [0.64, 0.188], [0.78, 0.21], [0.87, 0.234], [0.91, 0.236], [0.947, 0.213],
    [0.973, 0.168], [0.992, 0.091], [1, 0.03],
  ],
} as const;

/**
 * Deck artwork: the colour of the one-texel cell centred at `x` metres from the
 * stringer and `y` metres from the tail, or undefined to show the bare deck.
 */
export type BoardArt = (cell: { x: number; y: number }) => Swatch | undefined;

const texel = 1 / 16;
// Art floats just above the deck and keeps clear of the rails.
const artLift = 0.006;
const artInset = 0.02;

type Outline = readonly (readonly [number, number])[];
type ArtQuad = { x0: number; x1: number; y0: number; y1: number; swatch: Swatch };

function interpolate(outline: Outline, level: number, value: (index: number) => number) {
  const next = Math.max(1, outline.findIndex(([at]) => at >= level));
  const [from, to] = [outline[next - 1][0], outline[next][0]];
  const t = to > from ? Math.min(1, Math.max(0, (level - from) / (to - from))) : 0;
  return value(next - 1) + (value(next) - value(next - 1)) * t;
}

/** Samples the art on a texel grid, merging equal cells into rows and then columns within each deck section. */
function artQuads(outline: Outline, length: number, art: BoardArt) {
  const breaks = [
    ...Array.from({ length: Math.ceil(length / texel) }, (_, index) => index * texel),
    ...outline.map(([level]) => level * length),
    length,
  ].sort((a, b) => a - b).filter((y, index, all) => index === 0 || y - all[index - 1] > 1e-4);

  const quads: ArtQuad[] = [];
  let open = new Map<string, ArtQuad>();
  let openSection = -1;
  for (let row = 0; row < breaks.length - 1; row++) {
    const [y0, y1] = [breaks[row], breaks[row + 1]];
    const section = outline.findIndex(([level]) => level * length > (y0 + y1) / 2) - 1;
    const halfWidth = (y: number) => interpolate(outline, y / length, (index) => outline[index][1]);
    const width = Math.min(halfWidth(y0), halfWidth(y1)) - artInset;
    if (section !== openSection) open = new Map();
    openSection = section;
    if (width <= 0) {
      open = new Map();
      continue;
    }

    const runs: { x0: number; x1: number; swatch: Swatch | undefined }[] = [];
    const columns = Math.ceil(width / texel);
    for (let column = -columns; column < columns; column++) {
      const x0 = Math.max(-width, column * texel);
      const x1 = Math.min(width, (column + 1) * texel);
      if (x1 <= x0) continue;
      const swatch = art({ x: (column + 0.5) * texel, y: (y0 + y1) / 2 });
      const last = runs.at(-1);
      if (last && last.swatch === swatch && Math.abs(last.x1 - x0) < 1e-6) last.x1 = x1;
      else runs.push({ x0, x1, swatch });
    }

    const next = new Map<string, ArtQuad>();
    for (const { x0, x1, swatch } of runs) {
      if (!swatch) continue;
      const key = `${x0.toFixed(4)}|${x1.toFixed(4)}|${swatch}`;
      const quad = open.get(key);
      if (quad) quad.y1 = y1;
      next.set(key, quad ?? { x0, x1, y0, y1, swatch });
      if (!quad) quads.push(next.get(key) as ArtQuad);
    }
    open = next;
  }
  return quads;
}

/** A closed board displayed upright, with its deck facing +Z. */
export function uprightBoard(parent: ModelNode, name: string, {
  style, length, band, art, artSides = "front", at, lean = 0, color,
}: {
  style: keyof typeof outlines;
  length: number;
  /** Colour of a band across the widest part of the deck. */
  band?: Swatch;
  art?: BoardArt;
  /** Paint the art on the front deck only (wall boards) or on both decks (free-standing boards). */
  artSides?: "front" | "both";
  at?: Vec3;
  lean?: number;
  color?: Swatch;
}) {
  const outline = outlines[style];
  const snowboard = style === "snowboard";
  const thickness = snowboard ? 0.084 : 0.12;
  const centreZ = (level: number) => {
    const rocker = snowboard
      ? 0.9 * Math.max(0, Math.abs(2 * level - 1) - 0.62) ** 2
      : 0.16 * level ** 5 + 0.045 * (1 - level) ** 3;
    return lean * level * length + rocker;
  };
  const positions: Vec3[] = [thickness / 2, -thickness / 2].flatMap((side) =>
    outline.flatMap(([level, width]): Vec3[] => {
      const y = level * length;
      const z = side + centreZ(level);
      return [[-width, y, z], [width, y, z]];
    }));

  const back = outline.length * 2;
  const deckFaces: Vec3[] = [];
  const bandFaces: Vec3[] = [];
  const railFaces: Vec3[] = [];
  for (let section = 0; section < outline.length - 1; section++) {
    const a = section * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    const acrossBand = band !== undefined && outline[section][0] >= 0.37 && outline[section + 1][0] <= 0.55;
    (acrossBand ? bandFaces : deckFaces).push(
      [a, b, d], [a, d, c], [a + back, d + back, b + back], [a + back, c + back, d + back],
    );
    railFaces.push([a, c, c + back], [a, c + back, a + back], [b, d + back, d], [b, b + back, d + back]);
  }
  railFaces.push([0, back, 1], [1, back, back + 1],
    [back - 2, back - 1, 2 * back - 2], [back - 1, 2 * back - 1, 2 * back - 2]);

  // The deck is flat between outline levels, so the art follows it by the same piecewise-linear height.
  const deckZ = (y: number) => interpolate(outline, y / length, (index) => centreZ(outline[index][0]));
  const artFaces: Vec3[] = [];
  const artSwatches: Swatch[] = [];
  for (const { x0, x1, y0, y1, swatch } of art ? artQuads(outline, length, art) : []) {
    for (const side of artSides === "both" ? [1, -1] : [1]) {
      const offset = side * (thickness / 2 + artLift);
      const base = positions.length;
      positions.push(
        [x0, y0, deckZ(y0) + offset], [x1, y0, deckZ(y0) + offset],
        [x0, y1, deckZ(y1) + offset], [x1, y1, deckZ(y1) + offset],
      );
      artFaces.push(...(side > 0
        ? [[base, base + 1, base + 3], [base, base + 3, base + 2]] as Vec3[]
        : [[base, base + 3, base + 1], [base, base + 2, base + 3]] as Vec3[]));
      artSwatches.push(swatch, swatch);
    }
  }

  const board = mesh(parent, name, {
    at, positions, faces: [...deckFaces, ...bandFaces, ...railFaces, ...artFaces],
    color: color ?? (snowboard ? "water_1" : "paper_3"),
  });
  const railStart = deckFaces.length + bandFaces.length;
  const artStart = railStart + railFaces.length;
  for (const face of board.faces.slice(deckFaces.length, railStart)) face.finish = { swatch: band ?? "paper_3" };
  for (const face of board.faces.slice(railStart, artStart)) face.finish = { swatch: snowboard ? "metal_1" : "paper_2" };
  for (const [index, face] of board.faces.slice(artStart).entries()) face.finish = { swatch: artSwatches[index] };
  return board;
}
