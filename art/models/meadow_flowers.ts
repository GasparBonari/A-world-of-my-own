import { cylinder, merge, mesh, model, paint } from "../lib/mw";

type Point = readonly [number, number, number];

export function build() {
  const root = model("meadow_flowers");
  const flowers = [
    [-0.27, 0.14, 0.23, 0.17, "paper_3"],
    [0.23, 0.17, 0.33, 0.19, "paper_3"],
    [0, -0.24, 0.38, 0.16, "sky_1"],
    [0.38, -0.13, 0.2, 0.14, "sky_1"],
  ] as const;

  for (const [index, [x, z, height, radius, color]] of flowers.entries()) {
    cylinder(root, `stem_${index}`, {
      // Two texels across: four sides read the same as more.
      at: [x, 0, z], radius: 0.065, height, sides: 4, color: "leaf_2",
    });
    const petals: Point[] = [];
    const faces: Point[] = [];
    const corners = 12;
    for (let corner = 0; corner < corners; corner++) {
      const angle = corner * 2 * Math.PI / corners;
      const width = corner % 3 === 0 ? radius * 0.67 : radius;
      petals.push([Math.cos(angle) * width, 0.10 + Math.sin(angle) * 0.038, Math.sin(angle) * width]);
      const next = (corner + 1) % corners;
      faces.push([corners, next, corner], [corners + 1, corner, next]);
    }
    const bloom = mesh(root, `blossom_${index}`, {
      at: [x, height - 0.015, z], rotY: 28 * index,
      positions: [...petals, [0, 0.125, 0], [0, 0, 0]], faces, color,
    });
    paint(bloom, color === "paper_3" ? "paper_2" : "sky_0", ({ normal }) => normal[1] < 0);
    cylinder(root, `pollen_${index}`, {
      at: [x, height + 0.095, z], radius: 0.065, height: 0.05, sides: 4, color: "mustard_3",
    });
  }

  merge(root, "flowers", root.children);
  return root;
}
