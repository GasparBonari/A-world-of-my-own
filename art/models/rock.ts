import { cylinder, jitter, merge, model, rng, smooth, tile, type Params } from "../lib/mw";

export function build(p: Params) {
  const root = model("rock");
  const random = rng(p.seed ?? 1);

  for (const [index, [x, z, radius, height]] of [[0, 0, 0.96, 1.24], [0.78, 0.38, 0.52, 0.64], [-0.57, 0.63, 0.46, 0.47]].entries()) {
    const stone = cylinder(root, `stone_${index}`, {
      at: [x, 0, z], radius, height, sides: 7, rotY: 17 + index * 23, color: "rock_2",
    });
    for (const { vertices } of stone.faces) {
      for (const vertex of vertices) {
        vertex.x *= vertex.y > 0 ? 0.62 : 1;
        vertex.z *= vertex.y > 0 ? 0.7 : 1;
        vertex.x -= vertex.y * 0.18;
        if (vertex.y > 0) vertex.y += vertex.x * 0.36 - vertex.z * 0.14;
      }
    }
    tile(stone, "rock");
    smooth(stone);
    jitter(stone, random, 0.12);
  }

  merge(root, "boulders", root.children);
  return root;
}
