import { box, cylinder, extrude, merge, mesh, model, paint, type ModelNode } from "../lib/mw";

type Vec3 = [number, number, number];

/** A closed, thin prism through a convex outline in the boat's YZ plane, its faces turned away from its centre. */
function plate(parent: ModelNode, name: string, outline: readonly (readonly [z: number, y: number])[], thickness: number,
  color: "paper_3" | "paper_2") {
  const positions: Vec3[] = [-1, 1].flatMap((side) => outline.map(([z, y]): Vec3 => [side * thickness / 2, y, z]));
  const count = outline.length;
  const centre = positions.reduce<Vec3>((sum, [x, y, z]) => [sum[0] + x, sum[1] + y, sum[2] + z], [0, 0, 0])
    .map((value) => value / positions.length) as Vec3;
  const faces: Vec3[] = [];
  for (let i = 1; i < count - 1; i++) faces.push([0, i, i + 1], [count, count + i, count + i + 1]);
  for (let i = 0; i < count; i++) {
    const next = (i + 1) % count;
    faces.push([i, next, count + next], [i, count + next, count + i]);
  }
  const outward = faces.map(([a, b, c]): Vec3 => {
    const [pa, pb, pc] = [positions[a], positions[b], positions[c]];
    const u = pb.map((value, axis) => value - pa[axis]);
    const v = pc.map((value, axis) => value - pa[axis]);
    const normal = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const away = normal.reduce((sum, value, axis) => sum + value * (pa[axis] - centre[axis]), 0);
    return away < 0 ? [a, c, b] : [a, b, c];
  });
  return mesh(parent, name, { positions, faces: outward, color });
}

// Seen from above in the overview, the cream sails and the wooden deck carry the boat; the hull's dark bottom
// sits in the water. Bow toward +Z, which the fauna batch treats as forward.
export function build() {
  const root = model("sailboat");
  const deck: [number, number][] = [[0, 3], [0.6, 2.2], [0.95, 0.9], [1, -0.6], [0.9, -2.2], [0.7, -2.7],
    [-0.7, -2.7], [-0.9, -2.2], [-1, -0.6], [-0.95, 0.9], [-0.6, 2.2]];
  extrude(root, "keel", { polygon: deck.map(([x, z]) => [x * 0.6, z * 0.85]), height: 0.4, color: "roof_1" });
  const topsides = extrude(root, "topsides", { polygon: deck, height: 0.5, at: [0, 0.4, 0], color: "paper_3" });
  paint(topsides, "wood_3", ({ normal }) => normal[1] > 0.5);
  extrude(root, "stripe", { polygon: deck.map(([x, z]) => [x * 1.03, z * 1.01]), height: 0.14, at: [0, 0.48, 0], color: "roof_2" });
  const cabin = box(root, "cabin", { size: [1.1, 0.4, 1.3], at: [0, 0.9, -0.9], color: "paper_2" });
  paint(cabin, "cloth_1", ({ normal }) => Math.abs(normal[0]) > 0.5);
  cylinder(root, "mast", { radius: 0.08, height: 6.4, sides: 6, at: [0, 0.9, 0.5], color: "wood_1" });
  cylinder(root, "boom", { radius: 0.07, height: 2.5, sides: 6, at: [0, 1.35, 0.45], color: "wood_1" })
    .rotation.set(-Math.SQRT1_2, 0, 0, Math.SQRT1_2);
  plate(root, "mainsail", [[0.42, 1.5], [0.42, 7.1], [-1.95, 1.5]], 0.1, "paper_3");
  plate(root, "jib", [[0.62, 6.2], [2.75, 1.0], [0.7, 1.15]], 0.1, "paper_2");
  merge(root, "sailboat_mesh", root.children);
  return root;
}
