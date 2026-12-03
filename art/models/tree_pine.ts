import { cone, cylinder, jitter, merge, model, paint, rng, smooth, tile, type Params } from "../lib/mw";

export function build(p: Params) {
  const root = model("tree_pine");
  const random = rng(p.seed ?? 1);
  const height = p.height ?? 6.5;

  tile(cylinder(root, "trunk", { radius: 0.26, height: height * 0.84, sides: 7, color: "log_2" }), "bark");
  for (const [index, [y, radius, length]] of [[0.21, 1.66, 0.43], [0.39, 1.35, 0.38], [0.57, 1.0, 0.32], [0.73, 0.69, 0.27]].entries()) {
    const bough = cone(root, `bough_${index}`, {
      at: [index * 0.06, y * height, 0], radius, height: length * height,
      sides: 7, rotY: index * 23, color: index % 2 === 0 ? "pine_2" : "pine_3",
    });
    tile(bough, "pine", ({ normal }) => normal[1] >= 0);
    paint(bough, "pine_1", ({ normal }) => normal[1] < 0);
    smooth(bough, ({ normal }) => normal[1] >= 0);
    jitter(bough, random, 0.13);
  }

  merge(root, "pine", root.children);
  return root;
}
