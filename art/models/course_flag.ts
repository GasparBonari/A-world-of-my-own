// art/models/course_flag.ts: a marker pole with a pennant that lines the snowboard run's edges (8.4b).
// The pennant flies toward +X and shows both faces.
import { cylinder, merge, mesh, model, smooth, sphere, type Params } from "../lib/mw";

type Point = readonly [number, number, number];

const height = 1.7;
const pennantDepth = 0.03;

export function build(p: Params) {
  const root = model("course_flag");
  const lean = (p.lean ?? 4) * Math.PI / 180;

  smooth(sphere(root, "mound", { radius: 0.2, squash: 0.3, color: "snow_3" }));
  cylinder(root, "pole", { radius: 0.05, height, sides: 6, color: "wood_1" });
  cylinder(root, "tip", { at: [0, height, 0], radius: 0.05, height: 0.08, sides: 6, color: "mustard_2" });

  // A triangle hoisted on the pole, its tip drooping a little: front face, back face and three thin edges.
  const top = height - 0.04;
  const outline: readonly (readonly [number, number])[] = [
    [0.05, top], [0.05, top - 0.5], [0.05 + 0.72 * Math.cos(lean), top - 0.3 - 0.72 * Math.sin(lean)],
  ];
  const positions: Point[] = [1, -1].flatMap((side) => outline.map(([x, y]): Point => [x, y, side * pennantDepth / 2]));
  mesh(root, "pennant", {
    positions,
    faces: [[0, 1, 2], [3, 5, 4], [0, 3, 4], [0, 4, 1], [1, 4, 5], [1, 5, 2], [2, 5, 3], [2, 3, 0]],
    color: "mustard_2",
  });

  merge(root, "flag", root.children.slice());
  return root;
}
