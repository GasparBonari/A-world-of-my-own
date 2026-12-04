import { box, fx, interact, merge, model, paint } from "../lib/mw";

export function build() {
  const root = model("computer");
  box(root, "stand_foot", { at: [-0.05, 0, -0.16], size: [0.46, 0.105, 0.35], color: "metal_1" });
  box(root, "stand_neck", { at: [-0.05, 0.09, -0.22], size: [0.17, 0.34, 0.17], color: "metal_2" });
  const casework = box(root, "display_housing", { at: [-0.05, 0.31, -0.19], size: [1.31, 0.88, 0.19], color: "metal_0" });
  paint(casework, "metal_1", ({ normal }) => normal[1] > 0.5 || normal[2] < -0.5);
  box(root, "display_glass", { at: [-0.05, 0.411, -0.077], size: [1.13, 0.61, 0.06], color: "cloth_0" });

  const rows = [
    [-0.43, 0.84, "cloth_2"], [-0.21, 0.55, "water_3"], [-0.13, 0.61, "cloth_3"],
    [-0.13, 0.36, "mustard_3"], [-0.21, 0.68, "water_3"], [-0.32, 0.43, "cloth_2"],
  ] as const;
  const screenZ = -0.046;
  for (const [index, [start, width, color]] of rows.entries()) {
    box(root, `display_line_${index}`, {
      at: [start + width / 2, 0.926 - index * 0.082, screenZ], size: [width, 0.029, 0.025], color,
    });
  }
  box(root, "display_status", { at: [0.47, 0.342, -0.09], size: [0.1, 0.047, 0.045], color: "emissive_1" });
  box(root, "keyboard", { at: [-0.17, 0, 0.285], size: [0.83, 0.09, 0.34], color: "metal_2" });
  for (const [index, z] of [0.182, 0.282, 0.382].entries()) {
    box(root, `key_row_${index}`, { at: [-0.17, 0.084, z], size: [index === 2 ? 0.56 : 0.73, 0.025, 0.073], color: "paper_3" });
  }
  box(root, "mouse", { at: [0.51, 0, 0.22], size: [0.175, 0.104, 0.25], color: "metal_1" });
  merge(root, "computer_hardware", root.children);
  interact(root, "computer", { at: [-0.05, 0.16, 0.56], radius: 1.2 });
  fx(root, "screen", { at: [-0.05, 0.72, 0.015] });
  return root;
}
