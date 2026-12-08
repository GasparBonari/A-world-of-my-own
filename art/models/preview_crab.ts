import { box, cylinder, merge, model, paint, strut, type Params } from "../lib/mw";

/** Beach placeholder with a squat shell, split claws and alternating planted legs. */
export function build({ pose = 0 }: Params) {
  const root = model("preview_crab");
  const shell = cylinder(root, "shell", {
    radius: 0.45, radiusTop: 0.38, height: 0.25, sides: 6, at: [0, 0.2, 0], color: "roof_2",
  });
  shell.scale = [1, 1, 0.72];
  paint(shell, "roof_3", ({ normal }) => normal[1] > 0.5);
  for (const side of [-1, 1]) {
    for (const index of [-1, 0, 1]) {
      const step = (index === 0 ? -1 : 1) * side * pose;
      const knee = [side * (0.53 + 0.09 * step), 0.31, index * 0.21] as const;
      const toe = [side * (0.68 + 0.12 * step), step > 0 ? 0.14 : 0, index * 0.33] as const;
      strut(root, "thigh", { from: [side * 0.3, 0.24, index * 0.14], to: knee,
        sides: 3, radius: 0.09, color: "roof_2" });
      strut(root, "shin", { from: knee, to: toe, sides: 3, radius: 0.075, color: "roof_1" });
    }
    const clawY = 0.18 + 0.08 * pose * side;
    strut(root, "arm", { from: [side * 0.27, 0.29, 0.18], to: [side * 0.48, clawY + 0.09, 0.43],
      sides: 4, radius: 0.09, color: "roof_2" });
    box(root, "claw", { size: [0.33, 0.2, 0.23], at: [side * 0.49, clawY, 0.46], color: "roof_3" });
    for (const offset of [-0.105, 0.105]) {
      box(root, "pincer", { size: [0.125, 0.15, 0.22], at: [side * 0.49 + offset, clawY + 0.02, 0.59],
        rotY: -offset * 75, color: "roof_2" });
    }
    box(root, "eye", { size: [0.125, 0.16, 0.13], at: [side * 0.15, 0.38, 0.23], color: "roof_0" });
  }
  const crab = merge(root, "crab", root.children);
  crab.at = [0, -Math.min(...crab.faces.flatMap(({ vertices }) => vertices.map(({ y }) => y))), 0];
  return root;
}
