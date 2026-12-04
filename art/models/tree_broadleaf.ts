// Broadleaf tree: a cloud of round leaf clumps on a short trunk. Smooth-shaded
// clumps read as puffy masses, and the depth breaks between them draw the dark
// separations the references show. Params: tall (narrower crown and open forks), seed.
import { cylinder, jitter, merge, model, rng, smooth, sphere, tile, type Params } from "../lib/mw";

export function build(p: Params) {
  const root = model("tree_broadleaf");
  const random = rng(p.seed ?? 1);
  const tall = p.tall === 1;
  const trunkHeight = tall ? 4.5 : 3.2;

  const trunk = cylinder(root, "trunk", { radius: 0.3, height: trunkHeight, sides: 6, color: "log_2" });
  tile(trunk, "bark", ({ normal }) => Math.abs(normal[1]) < 0.5);
  jitter(trunk, random, 0.06);

  // Clump centres and radii: a crown, an upper ring and a lower skirt.
  const clumps: [x: number, y: number, z: number, radius: number][] = tall ? [[0.35, 5.65, 0, 1.2]] : [[0, 4.45, 0, 1.25]];
  const ringCount = tall ? 3 : 5;
  for (let index = 0; index < ringCount; index++) {
    const angle = (index * 360 / ringCount + random.range(-14, 14)) * Math.PI / 180;
    const reach = random.range(0.95, 1.2) * (tall ? 0.85 : 1);
    clumps.push([Math.sin(angle) * reach, random.range(3.55, 3.85) + (tall ? 1.08 : 0), Math.cos(angle) * reach, random.range(0.95, 1.12)]);
  }
  const skirtCount = tall ? 2 : 3;
  for (let index = 0; index < skirtCount; index++) {
    const angle = (36 + index * 360 / skirtCount + random.range(-18, 18)) * Math.PI / 180;
    const reach = random.range(1.25, 1.45);
    clumps.push([Math.sin(angle) * reach, random.range(2.8, 3.05) + (tall ? 0.95 : 0), Math.cos(angle) * reach, random.range(0.78, 0.9)]);
  }

  for (const [index, [x, , z]] of clumps.slice(1 + ringCount).entries()) {
    const limb = cylinder(root, `limb_${index}`, {
      at: [0, tall ? 2.65 : 2.2, 0], radius: 0.14, height: tall ? 1.5 : 1, sides: 4, color: "log_2",
    });
    for (const { vertices } of limb.faces) {
      for (const vertex of vertices) {
        const reach = vertex.y * (tall ? 0.62 : 0.75);
        vertex.x += x * reach;
        vertex.z += z * reach;
      }
    }
  }

  for (const [index, [x, y, z, radius]] of clumps.entries()) {
    const squash = 0.86;
    const clump = sphere(root, `clump_${index}`, {
      at: [x, y - radius * squash, z], radius, squash, rotY: random.range(0, 90), color: "leaf_1",
    });
    tile(clump, "leaf", ({ normal }) => normal[1] >= -0.5);
    smooth(clump);
    jitter(clump, random, 0.07);
  }

  merge(root, "broadleaf", root.children);
  return root;
}
