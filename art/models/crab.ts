import { box, cylinder, merge, model, paint, strut, type Params } from "../lib/mw";

/** Red shore crab with a squat shell, split claws and alternating planted legs. */
export function build({ pose = 0 }: Params) {
  const root = model("crab");
  const shell = cylinder(root, "shell", {
    radius: 0.38, radiusTop: 0.32, height: 0.19, sides: 6, at: [0, 0.17, 0], color: "roof_2",
  });
  shell.scale = [1, 1, 0.8];
  paint(shell, "roof_3", ({ normal }) => normal[1] > 0.5);
  for (const side of [-1, 1]) {
    for (const index of [-1, 0, 1]) {
      const step = (index === 0 ? -1 : 1) * side * pose;
      const knee = [side * (0.42 + 0.06 * step), 0.24, index * 0.17] as const;
      const toe = [side * (0.54 + 0.09 * step), step > 0 ? 0.10 : 0, index * 0.24] as const;
      strut(root, "thigh", { from: [side * 0.25, 0.21, index * 0.13], to: knee,
        sides: 3, radius: 0.08, color: "roof_2" });
      strut(root, "shin", { from: knee, to: toe, sides: 3, radius: 0.075, color: "roof_1" });
    }
    const clawY = 0.12 + 0.07 * pose * side;
    const clawX = side * 0.37;
    strut(root, "arm", { from: [side * 0.23, 0.23, 0.13], to: [clawX, clawY + 0.08, 0.36],
      sides: 4, radius: 0.09, color: "roof_2" });
    box(root, "claw", { size: [0.3, 0.18, 0.2], at: [clawX, clawY, 0.39], color: "roof_3" });
    for (const offset of [-0.09, 0.09]) {
      box(root, "pincer", { size: [0.125, 0.14, 0.18], at: [clawX + offset, clawY + 0.02, 0.50],
        rotY: -offset * 105, color: "roof_2" });
    }
    box(root, "eye", { size: [0.125, 0.13, 0.125], at: [side * 0.13, 0.29, 0.20], color: "roof_0" });
  }
  const crab = merge(root, "crab_mesh", root.children);
  crab.at = [0, -Math.min(...crab.faces.flatMap(({ vertices }) => vertices.map(({ y }) => y))), 0];
  return root;
}
