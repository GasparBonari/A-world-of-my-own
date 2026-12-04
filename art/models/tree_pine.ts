import { cylinder, merge, mesh, model, rng, smooth, tile, type Params } from "../lib/mw";

type Point = readonly [number, number, number];

export function build(p: Params) {
  const root = model("tree_pine");
  const random = rng(p.seed ?? 1);
  const height = p.height ?? 6.5;
  const spire = p.spire === 1;

  tile(cylinder(root, "trunk", { radius: 0.26, height: height * 0.82, sides: 7, color: "log_2" }), "bark");
  const tiers = spire
    ? [[0.32, 1.33, 0.35], [0.52, 1.03, 0.33], [0.71, 0.73, 0.29]]
    : [[0.24, 1.82, 0.36], [0.42, 1.48, 0.33], [0.59, 1.09, 0.29], [0.75, 0.72, 0.25]];
  const sides = spire ? 8 : 12;

  for (const [index, [base, radius, length]] of tiers.entries()) {
    const rise = length * height;
    const shoulder: Point[] = [];
    const branch: Point[] = [];
    const hem: Point[] = [];
    const faces: Point[] = [];

    for (let side = 0; side < sides; side++) {
      const angle = side * Math.PI * 2 / sides;
      const x = Math.cos(angle);
      const z = Math.sin(angle);
      const tip = side % 2 === 0;
      const reach = radius * random.range(0.94, 1.06);
      // The alternating tips hang below the notches, backed by a closed underside.
      shoulder.push([x * reach * 0.43, rise * (tip ? 0.4 : 0.47), z * reach * 0.43]);
      const bend = reach * (tip ? 0.81 : 0.56);
      branch.push([x * bend, rise * (tip ? 0.25 : 0.29), z * bend]);
      const edge = reach * (tip ? 1 : 0.62);
      hem.push([x * edge, rise * (tip ? random.range(-0.06, 0.02) : 0.17), z * edge]);
      const next = (side + 1) % sides;
      faces.push(
        [sides * 3, next, side],
        [side, next, sides + next],
        [side, sides + next, sides + side],
        [sides + side, sides + next, sides * 2 + next],
        [sides + side, sides * 2 + next, sides * 2 + side],
        [sides * 3 + 1, sides * 2 + side, sides * 2 + next],
      );
    }

    const bough = mesh(root, `bough_${index}`, {
      at: [index * 0.06, base * height, 0], rotY: index * 23,
      positions: [...shoulder, ...branch, ...hem, [0.1, rise, -0.05], [0, rise * 0.24, 0]],
      faces, color: "pine_2",
    });
    tile(smooth(bough), "pine");
  }

  merge(root, "pine", root.children);
  return root;
}
