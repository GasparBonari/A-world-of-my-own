import { box, colliderCircle, cylinder, mesh, model, paint, strut, tile } from "../lib/mw";

type Triple = [number, number, number];

export function build() {
  const root = model("rain_barrel");
  const sides = 8;
  const profile = [[0.16, 0.45], [0.44, 0.56], [0.96, 0.56], [1.24, 0.47]];
  const positions = profile.flatMap(([y, radius]) =>
    Array.from({ length: sides }, (_, side): Triple => {
      const angle = side * Math.PI * 2 / sides;
      return [radius * Math.cos(angle), y, radius * Math.sin(angle)];
    }));
  const faces: Triple[] = [];
  for (let ring = 0; ring < profile.length - 1; ring++) {
    for (let side = 0; side < sides; side++) {
      const a = ring * sides + side;
      const b = ring * sides + (side + 1) % sides;
      faces.push([a, a + sides, b + sides], [a, b + sides, b]);
    }
  }
  const top = positions.length - sides;
  for (let side = 1; side < sides - 1; side++) {
    faces.push([0, side, side + 1], [top, top + side + 1, top + side]);
  }
  const body = mesh(root, "oak_staves", { positions, faces, color: "wood_2" });
  paint(body, "wood_3", ({ normal }) => normal[0] * normal[2] > 0.25);

  cylinder(root, "lower_iron_hoop", { sides, at: [0, 0.28, 0], radius: 0.535, radiusTop: 0.593, height: 0.15, color: "metal_1" });
  cylinder(root, "upper_iron_hoop", { sides, at: [0, 0.96, 0], radius: 0.595, radiusTop: 0.55, height: 0.14, color: "metal_1" });
  const lid = cylinder(root, "oak_lid", { sides, at: [0, 1.22, 0], radius: 0.515, height: 0.14, color: "wood_3" });
  tile(lid, "planks", ({ normal }) => normal[1] > 0.5);
  box(root, "lid_grip", { at: [0, 1.36, 0], size: [0.38, 0.13, 0.17], color: "wood_1" });

  for (const [side, x] of [["left", -0.29], ["right", 0.29]] as const) {
    box(root, `stand_${side}`, { at: [x, 0, 0], size: [0.22, 0.16, 0.92], color: "wood_1" });
  }
  strut(root, "tap_body", { from: [0, 0.64, 0.52], to: [0, 0.64, 0.78], radius: 0.095, sides: 6, color: "mustard_2" });
  strut(root, "tap_spout", { from: [0, 0.69, 0.76], to: [0, 0.45, 0.76], radius: 0.083, sides: 6, color: "mustard_1" });
  box(root, "tap_lever", { at: [0.07, 0.71, 0.76], size: [0.29, 0.12, 0.15], color: "mustard_3" });
  colliderCircle(root, { at: [0, 0, 0], radius: 0.62 });
  return root;
}
