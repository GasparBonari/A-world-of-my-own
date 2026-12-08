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

/** A closed board displayed upright, with its deck facing +Z. */
export function uprightBoard(parent: ModelNode, name: string, {
  style, length, accent, at, lean = 0,
}: {
  style: keyof typeof outlines;
  length: number;
  accent: Swatch;
  at?: Vec3;
  lean?: number;
}) {
  const outline = outlines[style];
  const snowboard = style === "snowboard";
  const thickness = snowboard ? 0.084 : 0.12;
  const positions = [thickness / 2, -thickness / 2].flatMap((side) =>
    outline.flatMap(([level, width]): Vec3[] => {
      const y = level * length;
      const rocker = snowboard
        ? 0.9 * Math.max(0, Math.abs(2 * level - 1) - 0.62) ** 2
        : 0.16 * level ** 5 + 0.045 * (1 - level) ** 3;
      const z = side + lean * y + rocker;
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
    const acrossBand = outline[section][0] >= 0.37 && outline[section + 1][0] <= 0.55;
    (acrossBand ? bandFaces : deckFaces).push(
      [a, b, d], [a, d, c], [a + back, d + back, b + back], [a + back, c + back, d + back],
    );
    railFaces.push([a, c, c + back], [a, c + back, a + back], [b, d + back, d], [b, b + back, d + back]);
  }
  railFaces.push([0, back, 1], [1, back, back + 1],
    [back - 2, back - 1, 2 * back - 2], [back - 1, 2 * back - 1, 2 * back - 2]);

  const board = mesh(parent, name, {
    at, positions, faces: [...deckFaces, ...bandFaces, ...railFaces], color: snowboard ? "water_1" : "paper_3",
  });
  const railStart = deckFaces.length + bandFaces.length;
  for (const face of board.faces.slice(deckFaces.length, railStart)) face.finish = { swatch: accent };
  for (const face of board.faces.slice(railStart)) face.finish = { swatch: snowboard ? "metal_1" : "paper_2" };
  return board;
}
