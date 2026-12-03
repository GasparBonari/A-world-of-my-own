import { colliderCircle, cylinder, merge, mesh, model, paint, smooth } from "../lib/mw";

export function build() {
  const root = model("porch_planter");
  const pot = cylinder(root, "terracotta_pot", { radius: 0.28, height: 0.39, sides: 8, color: "roof_2" });
  for (const { vertices } of pot.faces) {
    for (const vertex of vertices) {
      if (vertex.y === 0) {
        vertex.x *= 0.74;
        vertex.z *= 0.74;
      }
    }
  }
  const rim = cylinder(root, "pot_rim", {
    at: [0, 0.30, 0], radius: 0.32, height: 0.14, sides: 8, color: "roof_3",
  });
  paint(rim, "wood_1", ({ normal }) => normal[1] > 0.5);

  const fronds = [
    [6, 0.65, 0.44], [65, 0.49, 0.58], [124, 0.59, 0.47], [185, 0.5, 0.63],
    [240, 0.63, 0.44], [300, 0.52, 0.53], [30, 0.26, 0.82],
  ];
  for (const [index, [angle, reach, rise]] of fronds.entries()) {
    const frond = mesh(root, `frond_${index}`, {
      at: [0, 0.422, 0], rotY: angle,
      positions: [
        [0, 0, 0], [-0.12, rise * 0.76, reach * 0.4], [0, rise * 0.85, reach * 0.49],
        [0.12, rise * 0.76, reach * 0.4], [0, rise, reach], [0, rise * 0.65, reach * 0.47],
      ],
      faces: [
        [0, 1, 2], [0, 2, 3], [1, 4, 2], [2, 4, 3],
        [0, 5, 1], [0, 3, 5], [1, 5, 4], [5, 3, 4],
      ],
      color: index % 2 === 0 ? "leaf_3" : "grass_3",
    });
    smooth(frond);
  }

  merge(root, "potted_plant", root.children);
  colliderCircle(root, { at: [0, 0, 0], radius: 0.32 });
  return root;
}
