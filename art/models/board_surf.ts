import { group, mesh, model, uprightBoard, type BoardArt, type ModelNode } from "../lib/mw";

/** The beach's pointed shortboard (7b.17), which the surfer picks up off the sand (9.3). */
const shortboard = { style: "shortboard", length: 1.83 } as const;

/** The fins hang this far below the bottom; the model's origin is at their tips. */
const finDraft = 0.075;
const deckBase = 0.06;

// Two one-texel pinlines either side of the stringer, running the board's length.
const shortboardArt: BoardArt = ({ x }) => Math.abs(x) > 1 / 16 && Math.abs(x) < 2 / 16 ? "roof_2" : undefined;

type Point = readonly [number, number, number];

/** A thin swept fin hanging below the bottom, its base `chord` long, toed by `toe` degrees. */
function fin(parent: ModelNode, name: string, [x, y, z]: Point, chord: number, depth: number, toe: number) {
  const half = 0.007;
  const turn = toe * Math.PI / 180;
  const profile: Point[] = [[0, 0, 0], [0, 0, -chord], [0, -depth, -chord * 0.95]];
  const positions = [-half, half].flatMap((side) => profile.map(([, py, pz]): Point => [
    x + side * Math.cos(turn) + pz * Math.sin(turn), y + py, z + pz * Math.cos(turn) - side * Math.sin(turn),
  ]));
  return mesh(parent, name, {
    positions,
    // Each side, then the leading, trailing and root edges.
    faces: [[0, 1, 2], [3, 5, 4], [0, 2, 5], [0, 5, 3], [1, 4, 5], [1, 5, 2], [0, 3, 4], [0, 4, 1]],
    color: "metal_0",
  });
}

export function addShortboard(parent: ModelNode, upright = false) {
  const { length } = shortboard;
  if (upright) {
    const lean = group(parent, "shortboard_lean", { at: [0, 0.02, 0] });
    const halfAngle = Math.atan(0.13) / 2;
    lean.rotation.set(Math.sin(halfAngle), 0, 0, Math.cos(halfAngle));
    parent = group(lean, "shortboard_upright", { at: [0, length / 2, -finDraft - deckBase] });
    parent.rotation.set(0, Math.SQRT1_2, Math.SQRT1_2, 0);
  }
  const board = group(parent, "board", { at: [0, finDraft, 0] });
  // Lay the upright board flat, deck up, with its nose toward +Z.
  const flat = group(board, "flat", { rotY: 180 });
  const deck = uprightBoard(flat, "deck", {
    ...shortboard, art: shortboardArt, artSides: upright ? "both" : "front", at: [0, deckBase, length / 2],
  });
  deck.rotation.set(-Math.SQRT1_2, 0, 0, Math.SQRT1_2);

  // A thruster: a centre fin near the tail and two side fins toed in toward the nose.
  const tail = -length / 2;
  fin(board, "fin_centre", [0, 0.035, tail + 0.18], 0.11, 0.11, 0);
  for (const sign of [-1, 1]) {
    fin(board, sign < 0 ? "fin_l" : "fin_r", [sign * 0.15, 0.028, tail + 0.4], 0.1, 0.1, -sign * 4);
  }
}

export function build() {
  const root = model("board_surf");
  addShortboard(root);
  return root;
}
