import { box, colliderBox, cylinder, merge, mesh, model, paint } from "../lib/mw";

type Point = readonly [number, number, number];

export function build() {
  const root = model("rope_fence");
  const posts = [-2.05, 0, 2.05];
  const tops = [1.01, 1.08, 1.04];

  for (const [index, x] of posts.entries()) {
    const height = tops[index];
    const post = box(root, `post_${index}`, {
      at: [x, 0, 0], size: [0.31, height, 0.31], rotY: index * 9 - 8, color: "wood_2",
    });
    paint(post, "wood_3", ({ normal }) => normal[1] > 0.5);
    cylinder(root, `rope_wrap_${index}`, {
      at: [x, height - 0.36, 0], radius: 0.23, height: 0.19, sides: 8, color: "sand_1",
    });
  }

  const sides = 6;
  const segments = 6;
  for (let span = 0; span < posts.length - 1; span++) {
    const positions: Point[] = [];
    const faces: Point[] = [];
    for (let segment = 0; segment <= segments; segment++) {
      const t = segment / segments;
      const x = posts[span] + (posts[span + 1] - posts[span]) * t;
      const y = tops[span] + (tops[span + 1] - tops[span]) * t - 0.265 - 0.28 * 4 * t * (1 - t);
      for (let side = 0; side < sides; side++) {
        const angle = side * 2 * Math.PI / sides;
        positions.push([x, y + 0.095 * Math.cos(angle), 0.095 * Math.sin(angle)]);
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

  merge(root, "posts_and_ropes", root.children);
  colliderBox(root, { at: [0, 0, 0], size: [4.42, 0.34] });
  return root;
}
