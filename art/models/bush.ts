// Round shrub of three to four leaf clumps, optionally dotted with flower
// clusters. Params: flowers (0 = none, 1 = red, 2 = gold), seed.
import { jitter, merge, model, paint, rng, smooth, sphere, tile, type Params } from "../lib/mw";

export function build(p: Params) {
  const root = model("bush");
  const random = rng(p.seed ?? 1);
  const flowers = p.flowers ?? 0;

  const clumps: [x: number, z: number, radius: number][] = [
    [0, 0, 0.62], [0.5, 0.18, 0.46], [-0.42, 0.24, 0.44], [0.08, -0.4, 0.42],
  ];
  for (const [index, [x, z, radius]] of clumps.entries()) {
    const clump = sphere(root, `clump_${index}`, {
      at: [x, 0, z], radius, squash: 0.8, rotY: random.range(0, 90), color: "leaf_1",
    });
    tile(clump, "leaf", ({ normal }) => normal[1] >= -0.4);
    smooth(clump);
    jitter(clump, random, 0.04);
  }

  if (flowers > 0) {
    const color = flowers === 1 ? "roof_2" : "mustard_3";
    for (const [index, [x, y, z]] of [[0.2, 0.92, 0.42], [-0.38, 0.62, 0.55], [0.62, 0.62, 0.45], [-0.12, 0.98, -0.1]].entries()) {
      const bloom = sphere(root, `flower_${index}`, { at: [x, y, z], radius: 0.13, squash: 0.7, color });
      paint(bloom, "paper_3", ({ normal }) => normal[1] > 0.8);
    }
  }

  merge(root, "shrub", root.children);
  return root;
}
