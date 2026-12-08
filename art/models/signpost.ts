// art/models/signpost.ts: a timber signpost with an arrow board per trail at a junction.
// Params: boards, and per board its angle: degrees about +Y from +X, the way three.js turns a model (signposts.ts).
import { box, colliderCircle, cone, merge, mesh, model, paint, type Params } from "../lib/mw";

type Point = readonly [number, number, number];

// An arrow in the XY plane, pointing along +X from the post.
const outline = [[0, -0.11], [0.82, -0.11], [0.98, 0], [0.82, 0.11], [0, 0.11]] as const;
const thickness = 0.05;

export function build(params: Params) {
  const boards = params.boards ?? 0;
  const root = model("signpost");
  box(root, "footing", { size: [0.36, 0.12, 0.36], color: "stone_1" });
  const post = box(root, "post", { size: [0.16, 2, 0.16], color: "wood_1" });
  paint(post, "wood_2", ({ normal }) => normal[1] > 0.5);
  cone(root, "cap", { at: [0, 2, 0], radius: 0.14, height: 0.12, sides: 4, rotY: 45, color: "wood_2" });

  for (let index = 0; index < boards; index++) {
    const angle = (params[`angle${index}`] ?? 0) * Math.PI / 180;
    const height = 1.78 - index * 0.27;
    // Turn about +Y the way three.js does, so +X ends up at (cos, 0, −sin).
    const turn = ([x, y, z]: Point): Point => [
      x * Math.cos(angle) + z * Math.sin(angle), height + y, -x * Math.sin(angle) + z * Math.cos(angle),
    ];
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
  }

  merge(root, "post_and_boards", root.children.slice());
  colliderCircle(root, { at: [0, 0, 0], radius: 0.2 });
  return root;
}
