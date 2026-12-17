import { colliderCircle, cylinder, interact, mesh, model, type ModelNode } from "../lib/mw";
import type { Swatch } from "../lib/mw/swatches";

type Vec3 = [number, number, number];

// A box turned about Z (the board's lean), front face toward +Z.
function leaningBox(parent: ModelNode, name: string, center: Vec3, [w, h, d]: Vec3, lean: number, color: Swatch) {
  const cos = Math.cos(lean);
  const sin = Math.sin(lean);
  const positions = [-1, 1].flatMap((sz) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([sx, sy]): Vec3 => {
    const x = sx * w / 2;
    const y = sy * h / 2;
    return [center[0] + x * cos - y * sin, center[1] + x * sin + y * cos, center[2] + sz * d / 2];
  }));
  return mesh(parent, name, { positions, color, faces: [
    [4, 5, 6], [4, 6, 7], [1, 0, 3], [1, 3, 2],
    [0, 1, 5], [0, 5, 4], [3, 7, 6], [3, 6, 2],
    [0, 4, 7], [0, 7, 3], [1, 2, 6], [1, 6, 5],
  ] });
}

/**
 * The troll's sign by the bridge's east footing (10.8): a crooked board nailed to a driftwood post, its front daubed
 * with dark strokes. The words are HTML in the note it opens; the strokes only say that something is written there.
 */
export function build() {
  const root = model("troll_sign");
  cylinder(root, "post", { at: [0, 0, -0.02], radius: 0.06, radiusTop: 0.05, height: 1.05, sides: 5, color: "wood_1" });
  const lean = -0.12;
  const board = [0, 0.78, 0.05] satisfies Vec3;
  leaningBox(root, "board", board, [0.78, 0.38, 0.05], lean, "wood_2");
  // Three lines of scrawl, uneven like the troll's hand.
  const strokes: [number, number, number][] = [[-0.22, 0.09, 0.3], [0.12, 0.09, 0.22], [-0.14, -0.02, 0.38], [0.2, -0.02, 0.12], [0.02, -0.12, 0.44]];
  for (const [index, [x, y, width]] of strokes.entries()) {
    const at: Vec3 = [board[0] + x * Math.cos(lean) - y * Math.sin(lean), board[1] + x * Math.sin(lean) + y * Math.cos(lean), board[2] + 0.03];
    leaningBox(root, `scrawl_${index}`, at, [width, 0.045, 0.012], lean + (index % 2 ? 0.06 : -0.04), "wood_0");
  }
  colliderCircle(root, { at: [0, 0, 0], radius: 0.15 });
  // "Read the sign": in front of the board.
  interact(root, "troll_sign", { at: [0, 1, 0.55], radius: 1.4 });
  return root;
}
