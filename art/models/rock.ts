import { merge, mesh, model, rng, smooth, tile, type Params } from "../lib/mw";

type Point = readonly [number, number, number];

export function build(p: Params) {
  const root = model("rock");
  const random = rng(p.seed ?? 1);

  const form = p.form ?? 0;
  const stones = form === 1 ? [[0, 0, 0.96, 1.05, 0.92]]
    : form === 2 ? [[0, 0, 1.45, 0.66, 0.51], [-0.66, -0.5, 0.57, 0.42, 0.74]]
    : [[0, 0, 0.96, 1.24, 0.86], [0.82, 0.37, 0.54, 0.59, 0.86], [-0.53, 0.71, 0.45, 0.43, 0.86]];
  const sides = form === 0 ? 7 : 6;
  for (const [index, [x, z, radius, height, depth]] of stones.entries()) {
    const rings = [[0.86, 0], [1, 0.33], [0.68, 0.81]];
    const positions = rings.flatMap(([width, level], ring) => {
      return Array.from({ length: sides }, (_, side): Point => {
        const angle = side * Math.PI * 2 / sides;
        const reach = radius * width * random.range(0.86, 1.13);
        const y = ring === 0 ? 0 : height * (level + random.range(-0.1, 0.1));
        return [Math.cos(angle) * reach - y * 0.21, y, Math.sin(angle) * reach * depth];
      });
    });
    positions.push([0, 0, 0], [-height * 0.25, height, -radius * 0.12]);

    const faces: Point[] = [];
    for (let side = 0; side < sides; side++) {
      const next = (side + 1) % sides;
      faces.push([sides * 3, side, next], [sides * 3 + 1, sides * 2 + next, sides * 2 + side]);
      for (let ring = 0; ring < rings.length - 1; ring++) {
        const lower = ring * sides;
        const upper = lower + sides;
        faces.push([lower + side, upper + next, lower + next], [lower + side, upper + side, upper + next]);
      }
    }

    const stone = mesh(root, `stone_${index}`, {
      at: [x, 0, z], rotY: 17 + index * 37, positions, faces, color: "rock_2",
    });
    tile(smooth(stone), "rock");
  }

  merge(root, "boulders", root.children);
  return root;
}
