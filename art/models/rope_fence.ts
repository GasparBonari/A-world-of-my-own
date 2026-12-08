import { box, colliderBox, cylinder, merge, mesh, model, paint, type ModelNode } from "../lib/mw";

type Point = readonly [number, number, number];
/** A post's foot and its height above the foot. */
export type RopePost = { at: Point; height: number; rotY: number };

/** Chunky timber posts with sagging rope between each pair, merged into one node, with a collider per span. */
export function ropeFence(root: ModelNode, posts: readonly RopePost[]) {
  for (const [index, { at, height, rotY }] of posts.entries()) {
    const post = box(root, `post_${index}`, { at, size: [0.31, height, 0.31], rotY, color: "wood_2" });
    paint(post, "wood_3", ({ normal }) => normal[1] > 0.5);
    cylinder(root, `rope_wrap_${index}`, {
      at: [at[0], at[1] + height - 0.36, at[2]], radius: 0.23, height: 0.19, sides: 8, color: "sand_1",
    });
  }

  const sides = 6;
  const segments = 6;
  for (let span = 0; span < posts.length - 1; span++) {
    const [from, to] = [posts[span], posts[span + 1]];
    const [dx, dz] = [to.at[0] - from.at[0], to.at[2] - from.at[2]];
    const length = Math.hypot(dx, dz);
    // The rope's ring turns with the span, so it reads round from any side.
    const [nx, nz] = [-dz / length, dx / length];
    const sag = 0.28 * length / 2.05;
    const positions: Point[] = [];
    const faces: Point[] = [];
    for (let segment = 0; segment <= segments; segment++) {
      const t = segment / segments;
      const x = from.at[0] + dx * t;
      const z = from.at[2] + dz * t;
      const top = from.at[1] + from.height + (to.at[1] + to.height - from.at[1] - from.height) * t;
      const y = top - 0.265 - sag * 4 * t * (1 - t);
      for (let side = 0; side < sides; side++) {
        const angle = side * 2 * Math.PI / sides;
        positions.push([x + nx * 0.095 * Math.sin(angle), y + 0.095 * Math.cos(angle), z + nz * 0.095 * Math.sin(angle)]);
        if (segment < segments) {
          const current = segment * sides + side;
          const next = segment * sides + (side + 1) % sides;
          faces.push([current, next, next + sides], [current, next + sides, current + sides]);
        }
      }
    }
    const end = segments * sides;
    for (let i = 1; i < sides - 1; i++) {
      faces.push([0, i + 1, i], [end, end + i, end + i + 1]);
    }

    const rope = mesh(root, `rope_span_${span}`, { positions, faces, color: "sand_2" });
    paint(rope, "sand_3", ({ normal }) => normal[1] > 0.5);
  }

  merge(root, "posts_and_ropes", root.children.filter(({ name }) => /^(post|rope)_/.test(name)));
  for (let span = 0; span < posts.length - 1; span++) {
    const [from, to] = [posts[span].at, posts[span + 1].at];
    const length = Math.hypot(to[0] - from[0], to[2] - from[2]);
    colliderBox(root, {
      at: [(from[0] + to[0]) / 2, Math.min(from[1], to[1]), (from[2] + to[2]) / 2],
      size: [length + 0.34, 0.34], rotY: Math.atan2(-(to[2] - from[2]), to[0] - from[0]) * 180 / Math.PI,
    });
  }
}

export function build() {
  const root = model("rope_fence");
  const tops = [1.01, 1.08, 1.04];
  ropeFence(root, [-2.05, 0, 2.05].map((x, index) => ({ at: [x, 0, 0], height: tops[index], rotY: index * 9 - 8 })));
  return root;
}
