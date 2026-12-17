import { merge, mesh, model, paint, strut, type Params } from "../lib/mw";

/**
 * An eagle ray, nose toward +Z: a broad, flat diamond with a raised back, a pale belly and a whip tail. It leaps from
 * the shallows, so pose −1 beats the wings down and 1 up. Every pose shares one origin.
 */
export function build({ pose = 0 }: Params) {
  const root = model("ray");
  // High enough that the lowest wing beat stays above the drooping tail tip, the ground line of every pose.
  const base = 0.25;
  // The outline from the nose round the right wing, the tail root and the left wing: [x, z, share of the wing beat].
  const outline = [
    [0, 0.55, 0], [0.42, 0.32, 0.45], [0.82, -0.04, 1], [0.34, -0.28, 0.4],
    [0, -0.42, 0], [-0.34, -0.28, 0.4], [-0.82, -0.04, 1], [-0.42, 0.32, 0.45],
  ] as const;
  const edge = outline.map(([x, z, beat]) => [x, base + 0.05 + beat * pose * 0.28, z] as const);
  const inner = outline.map(([x, z, beat]) => [x * 0.42, base + 0.12 + beat * pose * 0.1, z * 0.6] as const);
  const below = outline.map(([x, z, beat]) => [x * 0.42, base - 0.02 + beat * pose * 0.1, z * 0.6] as const);
  const positions = [...edge, ...inner, ...below, [0, base + 0.17, 0.04], [0, base - 0.04, 0.04]] as const;
  const count = outline.length;
  const top = count * 3;
  const bottom = top + 1;
  const faces: [number, number, number][] = [];
  for (let i = 0; i < count; i++) {
    const next = (i + 1) % count;
    // Wound so the top faces up and the belly down.
    faces.push([i, next, count + i], [next, count + next, count + i], [top, count + i, count + next]);
    faces.push([i, 2 * count + i, next], [next, 2 * count + i, 2 * count + next], [bottom, 2 * count + next, 2 * count + i]);
  }
  const body = mesh(root, "body", { positions, faces, color: "cloth_0" });
  paint(body, "paper_3", ({ normal }) => normal[1] < 0);
  strut(root, "tail", { from: [0, base + 0.05, -0.4], to: [0, 0.035, -1.35], radius: 0.035, sides: 4, color: "cloth_0" });
  const ray = merge(root, "ray_mesh", root.children);
  ray.at = [0, -Math.min(...ray.faces.flatMap(({ vertices }) => vertices.map(({ y }) => y))), 0];
  return root;
}
