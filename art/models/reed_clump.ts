import { cylinder, merge, mesh, model, rng, smooth, type ModelNode, type Params } from "../lib/mw";

type Swatch = "grass_1" | "grass_2" | "grass_3" | "leaf_1" | "leaf_2";

// A closed, folded blade: broad at the base, bending out toward the tip.
function blade(parent: ModelNode, name: string, { angle, width, height, lean, color }: {
  angle: number; width: number; height: number; lean: number; color: Swatch;
}) {
  const radians = angle * Math.PI / 180;
  const node = mesh(parent, name, {
    at: [Math.sin(radians) * 0.1, 0, Math.cos(radians) * 0.1],
    rotY: angle,
    positions: [
      [-width * 0.5, 0, 0], [width * 0.5, 0, 0], [0, 0, 0.1],
      [-width * 0.42, height * 0.62, lean * 0.35],
      [width * 0.42, height * 0.62, lean * 0.35],
      [0, height * 0.64, lean * 0.35 + 0.08], [0, height, lean],
    ],
    faces: [
      [0, 1, 2], [0, 3, 4], [0, 4, 1], [1, 4, 5], [1, 5, 2],
      [2, 5, 3], [2, 3, 0], [3, 6, 4], [4, 6, 5], [5, 6, 3],
    ],
    color,
  });
  smooth(node);
  return node;
}

// A fern frond: a wide leaf that arches out and droops at its tip.
function frond(parent: ModelNode, name: string, angle: number, length: number) {
  const radians = angle * Math.PI / 180;
  const node = mesh(parent, name, {
    at: [Math.sin(radians) * 0.08, 0, Math.cos(radians) * 0.08],
    rotY: angle,
    positions: [
      [-0.07, 0, 0], [0.07, 0, 0], [0, 0.04, 0.05],
      [-0.17, 0.3, length * 0.42], [0.17, 0.3, length * 0.42], [0, 0.36, length * 0.42],
      [-0.1, 0.24, length * 0.8], [0.1, 0.24, length * 0.8], [0, 0.29, length * 0.8],
      [0, 0.06, length],
    ],
    faces: [
      [0, 1, 2], [0, 3, 1], [1, 3, 4], [0, 2, 5], [0, 5, 3], [1, 4, 5], [1, 5, 2],
      [3, 6, 4], [4, 6, 7], [3, 5, 8], [3, 8, 6], [4, 8, 5], [4, 7, 8],
      [6, 9, 7], [6, 8, 9], [7, 9, 8],
    ],
    color: "leaf_2",
  });
  smooth(node);
  return node;
}

export function build(p: Params) {
  const root = model("reed_clump");
  const random = rng(p.seed ?? 1);

  for (let index = 0; index < 7; index++) {
    blade(root, `reed_${index}`, {
      angle: index * (360 / 7) + random.range(-14, 14),
      width: random.range(0.14, 0.18),
      height: random.range(0.85, 1.35),
      lean: random.range(0.12, 0.3),
      color: (["grass_1", "grass_2", "grass_3"] as const)[index % 3],
    });
  }

  // Cattails stand a little above the blades so their brown heads read at 16 px per metre.
  for (let index = 0; index < 3; index++) {
    const angle = (index * 120 + random.range(0, 40)) * Math.PI / 180;
    const x = Math.sin(angle) * 0.13;
    const z = Math.cos(angle) * 0.13;
    const height = random.range(1.15, 1.5);
    cylinder(root, `stalk_${index}`, { radius: 0.065, height, sides: 5, at: [x, 0, z], color: "olive_2" });
    const head = cylinder(root, `head_${index}`, {
      radius: 0.095, height: 0.3, sides: 6, at: [x, height - 0.38, z], color: index === 1 ? "wood_0" : "log_2",
    });
    smooth(head, (face) => Math.abs(face.normal[1]) < 0.5);
  }

  for (let index = 0; index < 4; index++) {
    frond(root, `frond_${index}`, index * 90 + 45 + random.range(-15, 15), random.range(0.55, 0.75));
  }

  merge(root, "reeds", root.children);
  return root;
}
