// art/models/signpost.ts: a timber signpost with a lettered arrow board per trail at a junction (7d.11).
// Params: post, the signpost's index in islandDef.signposts; its boards' angles and labels come from signposts.ts.
import {
  boardHalfHeight, boardTextStart, labelWidth, letterTexel, signpostLayout,
} from "../../src/world/locations/signposts";
import { islandDef } from "../../src/world/terrain/islandDef";
import { box, colliderCircle, cone, merge, mesh, model, paint, type Params } from "../lib/mw";

type Point = readonly [number, number, number];

const thickness = 0.05;
// Letters stand just proud of each face, closer than the outline pass inks.
const inset = thickness / 2 + 0.004;
const postHeight = 2.4;
const topBoard = 2.1;
const boardSpacing = 0.5;

/** Capitals five texels tall, as rows of lit (#) texels. Widths match signposts.ts. */
const glyphs: Record<string, readonly string[]> = {
  A: [".#.", "#.#", "###", "#.#", "#.#"],
  B: ["##.", "#.#", "##.", "#.#", "##."],
  C: [".##", "#..", "#..", "#..", ".##"],
  E: ["###", "#..", "##.", "#..", "###"],
  F: ["###", "#..", "##.", "#..", "#.."],
  G: [".##", "#..", "#.#", "#.#", ".##"],
  H: ["#.#", "#.#", "###", "#.#", "#.#"],
  I: ["#", "#", "#", "#", "#"],
  K: ["#.#", "#.#", "##.", "#.#", "#.#"],
  L: ["#..", "#..", "#..", "#..", "###"],
  M: ["#...#", "##.##", "#.#.#", "#...#", "#...#"],
  N: ["#..#", "##.#", "#.##", "#..#", "#..#"],
  O: [".#.", "#.#", "#.#", "#.#", ".#."],
  P: ["##.", "#.#", "##.", "#..", "#.."],
  S: [".##", "#..", ".#.", "..#", "##."],
  T: ["###", ".#.", ".#.", ".#.", ".#."],
  U: ["#.#", "#.#", "#.#", "#.#", "###"],
  " ": ["..", "..", "..", "..", ".."],
};

type Rect = { x: number; y: number; width: number; height: number };

/** A label's lit texels as rectangles, in texels from its top left: each row's runs, merged down while they repeat. */
export function letterRects(label: string): Rect[] {
  const rects: Rect[] = [];
  let left = 0;
  for (const character of label.toUpperCase()) {
    const glyph = glyphs[character];
    if (!glyph) throw new Error(`No signpost glyph for "${character}"`);
    let open = new Map<string, Rect>();
    glyph.forEach((row, y) => {
      const next = new Map<string, Rect>();
      for (const run of row.matchAll(/#+/g)) {
        const key = `${run.index},${run[0].length}`;
        const rect = open.get(key) ?? { x: left + run.index, y, width: run[0].length, height: 0 };
        if (rect.height === 0) rects.push(rect);
        rect.height++;
        next.set(key, rect);
      }
      open = next;
    });
    left += glyph[0].length + 1;
  }
  return rects;
}

export function build(params: Params) {
  const layout = signpostLayout(islandDef)[params.post ?? 0];
  if (!layout) throw new Error(`No signpost ${params.post}`);
  const root = model("signpost");
  box(root, "footing", { size: [0.36, 0.12, 0.36], color: "stone_1" });
  const post = box(root, "post", { size: [0.16, postHeight, 0.16], color: "wood_1" });
  paint(post, "wood_2", ({ normal }) => normal[1] > 0.5);
  cone(root, "cap", { at: [0, postHeight, 0], radius: 0.14, height: 0.12, sides: 4, rotY: 45, color: "wood_2" });

  const h = boardHalfHeight;
  layout.boards.forEach(({ angle: degrees, label }, index) => {
    const angle = degrees * Math.PI / 180;
    const height = topBoard - index * boardSpacing;
    // Turn about +Y the way three.js does, so +X ends up at (cos, 0, −sin).
    const turn = ([x, y, z]: Point): Point => [
      x * Math.cos(angle) + z * Math.sin(angle), height + y, -x * Math.sin(angle) + z * Math.cos(angle),
    ];
    // An arrow in the XY plane, pointing along +X from the post, as long as its lettering.
    const textEnd = boardTextStart + labelWidth(label) * letterTexel;
    const end = textEnd + letterTexel;
    const outline = [[0, -h], [end, -h], [end + h, 0], [end, h], [0, h]] as const;
    const positions = [
      ...outline.map(([x, y]) => turn([x, y, thickness / 2])),
      ...outline.map(([x, y]) => turn([x, y, -thickness / 2])),
    ];
    const count = outline.length;
    const faces: Point[] = [];
    for (let corner = 1; corner < count - 1; corner++) {
      faces.push([0, corner, corner + 1], [count, count + corner + 1, count + corner]);
    }
    for (let corner = 0; corner < count; corner++) {
      const next = (corner + 1) % count;
      faces.push([corner, count + corner, count + next], [corner, count + next, next]);
    }
    const board = mesh(root, `board_${index}`, { positions, faces, color: "wood_1" });
    // The faces carry the lighter paint; the edges stay bare timber.
    paint(board, "sand_2", ({ normal }) => Math.abs(normal[0] * Math.sin(angle) + normal[2] * Math.cos(angle)) > 0.9);

    // The name reads from the post toward the point on the front, and mirrored to read the right way on the back.
    const letters: Point[] = [];
    const letterFaces: Point[] = [];
    for (const { x, y, width, height: rows } of letterRects(label)) {
      const left = boardTextStart + x * letterTexel;
      const right = left + width * letterTexel;
      const top = (2.5 - y) * letterTexel;
      const bottom = top - rows * letterTexel;
      for (const side of [1, -1]) {
        const [from, to] = side > 0 ? [left, right] : [boardTextStart + textEnd - right, boardTextStart + textEnd - left];
        const corners: Point[] = [[from, bottom, 0], [to, bottom, 0], [to, top, 0], [from, top, 0]];
        const base = letters.length;
        letters.push(...corners.map(([cx, cy]) => turn([cx, cy, side * inset])));
        letterFaces.push(...(side > 0
          ? [[base, base + 1, base + 2], [base, base + 2, base + 3]]
          : [[base, base + 2, base + 1], [base, base + 3, base + 2]]) as Point[]);
      }
    }
    mesh(root, `letters_${index}`, { positions: letters, faces: letterFaces, color: "wood_0" });
  });

  merge(root, "post_and_boards", root.children.slice());
  colliderCircle(root, { at: [0, 0, 0], radius: 0.2 });
  return root;
}
