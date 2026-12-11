import { mesh, model } from "../lib/mw";

export function build() {
  const root = model("course_pickup");
  const positions: [number, number, number][] = [
    [0, 0.875, 0], [-0.3125, 0.4375, 0], [0, 0, 0], [0.3125, 0.4375, 0],
    [0, 0.4375, 0.1875], [0, 0.4375, -0.1875],
  ];
  const faces: [number, number, number][] = [
    [4, 0, 1], [4, 1, 2], [4, 2, 3], [4, 3, 0],
    [5, 1, 0], [5, 2, 1], [5, 3, 2], [5, 0, 3],
  ];
  const diamond = mesh(root, "diamond", { positions, faces, color: "mustard_2" });
  for (const [index, face] of diamond.faces.entries()) {
    if (index % 4 === 0 || index % 4 === 3) face.finish = { swatch: "mustard_3" };
    if (index % 4 === 2) face.finish = { swatch: "mustard_1" };
  }
  return root;
}
