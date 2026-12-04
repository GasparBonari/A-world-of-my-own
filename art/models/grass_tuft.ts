import { merge, mesh, model, rng, smooth, type Params } from "../lib/mw";

export function build(p: Params) {
  const root = model("grass_tuft");
  const random = rng(p.seed ?? 1);

  for (let index = 0; index < 4; index++) {
    const width = random.range(0.13, 0.19);
    const height = random.range(0.35, 0.59);
    const reach = random.range(0.24, 0.44);
    const angle = index * 90 + random.range(-12, 12);
    const radians = angle * Math.PI / 180;
    // Each blade is a closed fold with a broad face and a bent tip.
    const blade = mesh(root, `blade_${index}`, {
      at: [Math.sin(radians) * 0.12, 0, Math.cos(radians) * 0.12],
      rotY: angle,
      positions: [
        [-width * 0.32, 0, 0], [width * 0.32, 0, 0], [0, 0, 0.12],
        [-width * 0.5, height * 0.66, reach * 0.47],
        [width * 0.5, height * 0.66, reach * 0.47],
        [0, height * 0.69, reach * 0.64], [0, height, reach],
      ],
      faces: [
        [0, 1, 2], [0, 3, 4], [0, 4, 1], [1, 4, 5], [1, 5, 2],
        [2, 5, 3], [2, 3, 0], [3, 6, 4], [4, 6, 5], [5, 6, 3],
      ],
      color: index % 2 === 0 ? "grass_3" : "grass_2",
    });
    smooth(blade);
  }

  merge(root, "blades", root.children);
  return root;
}
