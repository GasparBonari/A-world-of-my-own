// art/models/finish_arch.ts: the snowboard run's finish (8.4b), built like the ski lift's base station: log posts
// on stone footings under a red shingled gable with snow on the ridge, and a chequered banner facing the rider,
// who arrives from +Z. Params: span (clear width between the posts).
import { box, colliderCircle, cylinder, merge, mesh, model, paint, prism, strut, tile, type Params } from "../lib/mw";

type Point = [number, number, number];

const postHeight = 4.4;
const postRadius = 0.26;
const bannerTop = 4.0;
const cell = 0.5;
const rows = 2;
const bannerDepth = 0.08;
// The chequers stand just proud of each face, closer than the outline pass inks.
const proud = bannerDepth / 2 + 0.004;

export function build(p: Params) {
  const span = p.span ?? 12;
  const root = model("finish_arch");
  const postX = span / 2 + postRadius;

  for (const [index, side] of [-1, 1].entries()) {
    const x = side * postX;
    const footing = box(root, `footing_${index}`, { at: [x, 0, 0], size: [0.9, 0.45, 0.9], color: "stone_1" });
    tile(footing, "cobbles", ({ normal }) => Math.abs(normal[1]) < 0.5);
    paint(footing, "stone_3", ({ normal }) => normal[1] > 0.5);
    tile(cylinder(root, `post_${index}`, {
      at: [x, 0.45, 0], radius: postRadius, height: postHeight - 0.45, sides: 8, color: "log_2",
    }), "bark", ({ normal }) => Math.abs(normal[1]) < 0.5);
    // Knee braces from each post in to the beam, on both faces.
    for (const z of [-0.2, 0.2]) {
      strut(root, `brace_${index}_${z < 0 ? "back" : "front"}`, {
        from: [x - side * postRadius * 0.6, postHeight - 1.1, z], to: [x - side * 1.05, postHeight, z],
        radius: 0.08, sides: 4, roll: 45, color: "wood_1",
      });
    }
  }

  const beamLength = 2 * postX + 0.9;
  const beam = box(root, "beam", { at: [0, postHeight, 0], size: [beamLength, 0.36, 0.5], color: "log_2" });
  tile(beam, "bark", ({ normal }) => Math.abs(normal[1]) < 0.5, { rotate: 90 });
  paint(beam, "log_3", ({ normal }) => Math.abs(normal[0]) > 0.5);

  // A shallow gable over the beam keeps the arch in the lift's family, with packed snow along its ridge.
  const roofY = postHeight + 0.36;
  const roof = prism(root, "roof", { at: [0, roofY, 0], size: [beamLength + 0.4, 0.62, 1.3], color: "roof_2" });
  tile(roof, "shingles", ({ normal }) => normal[1] > 0.3, { rotate: 90 });
  paint(roof, "wood_1", ({ normal }) => normal[1] < -0.5);
  paint(roof, "roof_1", ({ normal }) => Math.abs(normal[0]) > 0.9);
  const ridge = box(root, "ridge_snow", { at: [0, roofY + 0.5, 0], size: [beamLength + 0.2, 0.16, 0.36], color: "snow_3" });
  paint(ridge, "snow_2", ({ normal }) => normal[1] < 0.5);

  // The banner hangs under the beam on short ropes. Its chequers alternate cream and dark on both faces.
  const columns = Math.max(4, 2 * Math.floor(span * 0.75 / (2 * cell)));
  const bannerWidth = columns * cell;
  const bannerBottom = bannerTop - rows * cell;
  box(root, "banner", {
    at: [0, bannerBottom - 0.06, 0], size: [bannerWidth + 0.12, rows * cell + 0.12, bannerDepth], color: "metal_0",
  });
  for (const x of [-bannerWidth / 2 + 0.3, bannerWidth / 2 - 0.3]) {
    box(root, `rope_${x < 0 ? "left" : "right"}`, {
      at: [x, bannerTop + 0.06, 0], size: [0.06, postHeight - bannerTop - 0.06, 0.06], color: "sand_2",
    });
  }
  const positions: Point[] = [];
  const faces: [number, number, number][] = [];
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      if ((row + column) % 2) continue;
      const x0 = -bannerWidth / 2 + column * cell;
      const y0 = bannerBottom + row * cell;
      for (const side of [1, -1]) {
        const base = positions.length;
        const z = side * proud;
        positions.push([x0, y0, z], [x0 + cell, y0, z], [x0 + cell, y0 + cell, z], [x0, y0 + cell, z]);
        faces.push(...(side > 0
          ? [[base, base + 1, base + 2], [base, base + 2, base + 3]] as [number, number, number][]
          : [[base, base + 2, base + 1], [base, base + 3, base + 2]] as [number, number, number][]));
      }
    }
  }
  mesh(root, "chequers", { positions, faces, color: "paper_3" });

  merge(root, "arch", root.children.slice());

  for (const side of [-1, 1]) colliderCircle(root, { at: [side * postX, 0, 0], radius: 0.5 });
  return root;
}
