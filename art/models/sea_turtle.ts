import { box, extrude, merge, mesh, model, paint, smooth, type Params } from "../lib/mw";

/**
 * A green sea turtle cruising at the surface, nose toward +Z: a low domed shell over a pale plastron, the head raised
 * to breathe. Pose −1 sweeps the long front flippers forward and 1 back, with the rear flippers in counter-phase.
 * Every pose shares one origin, so the shell never shifts between frames.
 */
export function build({ pose = 0 }: Params) {
  const root = model("sea_turtle");
  // [z, rim height, half-width, dome height, belly depth], tail to nose.
  const rings = [
    [-0.52, 0.12, 0.14, 0.06, 0.04],
    [-0.38, 0.13, 0.34, 0.17, 0.07],
    [-0.12, 0.14, 0.45, 0.25, 0.1],
    [0.14, 0.14, 0.45, 0.24, 0.1],
    [0.36, 0.13, 0.34, 0.16, 0.07],
    [0.5, 0.12, 0.17, 0.07, 0.04],
  ];
  const sides = 8;
  const positions = rings.flatMap(([z, y, rx, top, belly]) => Array.from({ length: sides }, (_, i) => {
    const angle = i * 2 * Math.PI / sides;
    const lift = Math.sin(angle);
    return [rx * Math.cos(angle), y + lift * (lift > 0 ? top : belly), z] as const;
  }));
  const faces: [number, number, number][] = [];
  for (let ring = 0; ring < rings.length - 1; ring++) {
    for (let i = 0; i < sides; i++) {
      const a = ring * sides + i;
      const b = ring * sides + (i + 1) % sides;
      faces.push([a, b, a + sides], [b, b + sides, a + sides]);
    }
  }
  const nose = (rings.length - 1) * sides;
  for (let i = 1; i < sides - 1; i++) faces.push([0, i + 1, i], [nose, nose + i, nose + i + 1]);
  const shell = smooth(mesh(root, "shell", { positions, faces, color: "olive_1" }));
  paint(shell, "olive_2", ({ normal }) => normal[1] > 0.55);
  paint(shell, "sand_2", ({ normal }) => normal[1] < -0.4);

  box(root, "neck", { size: [0.16, 0.13, 0.16], at: [0, 0.1, 0.48], color: "olive_3" });
  box(root, "head", { size: [0.22, 0.17, 0.26], at: [0, 0.16, 0.6], color: "olive_3" });
  box(root, "eyes", { size: [0.24, 0.07, 0.07], at: [0, 0.26, 0.7], color: "outline_0" });

  for (const side of [-1, 1]) {
    const name = side < 0 ? "left" : "right";
    // Each flipper turns about its shoulder, so the polygon starts there.
    const front = extrude(root, `flipper_front_${name}`, {
      polygon: [[0, 0.1], [side * 0.3, 0.06], [side * 0.6, -0.17], [side * 0.55, -0.27], [side * 0.26, -0.13], [0, -0.1]],
      height: 0.1, at: [side * 0.36, 0.08, 0.24], color: "olive_3",
    });
    const sweep = side * pose * 0.5;
    front.rotation.set(0, Math.sin(sweep / 2), 0, Math.cos(sweep / 2));
    const rear = extrude(root, `flipper_rear_${name}`, {
      polygon: [[0, 0.06], [side * 0.18, 0.02], [side * 0.25, -0.15], [0, -0.1]],
      height: 0.1, at: [side * 0.2, 0.08, -0.4], color: "olive_3",
    });
    const kick = -side * pose * 0.3;
    rear.rotation.set(0, Math.sin(kick / 2), 0, Math.cos(kick / 2));
  }
  // The flippers only turn about the vertical, so every pose shares the belly's low point.
  const turtle = merge(root, "turtle_mesh", root.children);
  turtle.at = [0, -Math.min(...turtle.faces.flatMap(({ vertices }) => vertices.map(({ y }) => y))), 0];
  return root;
}
