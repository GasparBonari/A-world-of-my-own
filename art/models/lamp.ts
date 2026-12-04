import { cylinder, fx, merge, model, paint } from "../lib/mw";

export function build() {
  const root = model("lamp");
  cylinder(root, "weighted_base", { radius: 0.22, height: 0.135, sides: 8, color: "metal_1" });
  cylinder(root, "brass_foot", { at: [0, 0.12, -0.085], radius: 0.13, height: 0.14, sides: 8, color: "mustard_2" });
  cylinder(root, "brass_stem", { at: [0, 0.215, -0.085], radius: 0.077, height: 0.64, sides: 6, color: "mustard_3" });
  const shade = cylinder(root, "enameled_shade", {
    at: [0, 0.75, -0.005], radius: 0.305, height: 0.285, sides: 8, color: "metal_1",
  });
  for (const { vertices } of shade.faces) {
    for (const vertex of vertices) {
      if (vertex.y < 0.2) continue;
      vertex.x *= 0.48;
      vertex.z *= 0.48;
    }
  }
  paint(shade, "mustard_3", ({ normal }) => normal[1] < -0.5);
  cylinder(root, "light_diffuser", { at: [0, 0.687, 0.019], radius: 0.189, height: 0.103, sides: 8, color: "emissive_3" });
  merge(root, "desk_lamp", root.children);
  fx(root, "lamp", { at: [0, 0.72, 0.07] });
  return root;
}
