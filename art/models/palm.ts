import { cylinder, jitter, merge, mesh, model, paint, rng, smooth, tile, type Params } from "../lib/mw";

export function build(p: Params) {
  const root = model("palm");
  const random = rng(p.seed ?? 1);
  const height = p.height ?? 6.35;
  const lean = 1.12;

  for (let index = 0; index < 8; index++) {
    const radius = 0.29 - index * 0.013;
    const trunk = cylinder(root, `trunk_${index}`, {
      at: [0, index * height / 8, 0], radius, height: height / 8 + 0.04, sides: 6,
      color: index % 3 === 0 ? "log_3" : "wood_2",
    });
    for (const { vertices } of trunk.faces) {
      for (const vertex of vertices) vertex.x += lean * ((vertex.y / height) + index / 8) ** 2;
    }
  }

  cylinder(root, "fruit", { at: [lean, height - 0.34, 0], radius: 0.34, height: 0.51, sides: 7, color: "log_2" });

  for (let index = 0; index < 8; index++) {
    const length = random.range(1.62, 2.53);
    const width = random.range(0.35, 0.54);
    const frond = mesh(root, `frond_${index}`, {
      at: [lean, height, 0], rotY: index * 45 + random.range(-11, 11),
      positions: [
        [0, 0, 0], [-width, 0.27, length * 0.45], [0, 0.7, length * 0.47],
        [width, 0.27, length * 0.45], [-width * 0.66, -0.05, length * 0.79],
        [width * 0.66, -0.05, length * 0.79], [0, -0.54, length], [0, 0.11, length * 0.46],
      ],
      faces: [
        [0, 1, 2], [0, 2, 3], [1, 4, 2], [2, 5, 3], [2, 4, 6], [2, 6, 5],
        [0, 7, 1], [0, 3, 7], [7, 4, 1], [7, 3, 5], [7, 6, 4], [7, 5, 6],
      ],
      color: index % 2 === 0 ? "leaf_3" : "grass_3",
    });
    tile(frond, "leaf", ({ normal }) => normal[1] >= 0);
    paint(frond, "leaf_1", ({ normal }) => normal[1] < 0);
    smooth(frond);
    jitter(frond, random, 0.075);
  }

  merge(root, "palm_canopy_and_trunk", root.children);
  return root;
}
