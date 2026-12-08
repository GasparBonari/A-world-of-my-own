import { box, extrude, fx, interact, merge, mesh, model, paint, smooth, type ModelNode } from "../lib/mw";

type Triple = [number, number, number];

function keyboard(root: ModelNode) {
  const at = [-0.17, 0, 0.278] as const;
  const top = (z: number) => 0.064 - z * 0.11;
  const casing = extrude(root, "keyboard_case", {
    at, height: 0.064, color: "metal_0",
    polygon: [
      [-0.475, -0.15], [-0.441, -0.182], [0.441, -0.182], [0.475, -0.15],
      [0.475, 0.15], [0.441, 0.182], [-0.441, 0.182], [-0.475, 0.15],
    ],
  });
  for (const { vertices } of casing.faces) {
    for (const vertex of vertices) if (vertex.y > 0.01) vertex.y = top(vertex.z);
  }
  paint(casing, "metal_1", ({ normal }) => normal[1] > 0.9);

  const rows = [
    [1.2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.65],
    [1.45, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.25],
    [1.7, 1, 1, 1, 1, 1, 1, 1, 1, 1.7],
    [2.05, 1, 1, 1, 1, 1, 1, 1, 1.85],
    [1.15, 1, 1.1, 4.15, 1.2, 1.05, 1.05],
  ];
  const positions: Triple[] = [];
  const faces: Triple[] = [];
  const swatches: ("paper_3" | "paper_1" | "cloth_2")[] = [];
  // Paint individual key tops over the dark key bed within the prop's triangle budget.
  for (const [row, widths] of rows.entries()) {
    const unit = 0.889 / widths.reduce((sum, width) => sum + width, 0);
    const back = (row - 2) * 0.067 - 0.025;
    const front = back + 0.05;
    let left = -0.4445;
    for (const [column, width] of widths.entries()) {
      const start = left + 0.009;
      left += width * unit;
      const end = left - 0.009;
      const base = positions.length;
      positions.push([start, top(back) + 0.011, back], [end, top(back) + 0.011, back],
        [start, top(front) + 0.011, front], [end, top(front) + 0.011, front]);
      faces.push([base, base + 2, base + 1], [base + 1, base + 2, base + 3]);
      const accent = (row === 0 && column === 0) || (row === 2 && column === widths.length - 1);
      swatches.push(accent ? "cloth_2" : width > 1 && width < 3 ? "paper_1" : "paper_3");
    }
  }
  const keys = mesh(root, "keycaps", { at, positions, faces, color: "paper_3" });
  for (const [index, face] of keys.faces.entries()) face.finish = { swatch: swatches[Math.floor(index / 2)] };
}

function mouse(root: ModelNode) {
  const at = [0.51, 0, 0.235] as const;
  const outline = [
    [-0.068, -0.162], [0.068, -0.162], [0.105, -0.103], [0.113, 0.069],
    [0.073, 0.156], [-0.073, 0.156], [-0.113, 0.069], [-0.105, -0.103],
  ] as const;
  const shoulderHeights = [0.054, 0.054, 0.077, 0.104, 0.074, 0.074, 0.104, 0.077];
  const ridge = [0, 0.129, 0.028] as const;
  const positions: Triple[] = [
    ...outline.map(([x, z]): Triple => [x, 0, z]),
    ...outline.map(([x, z], index): Triple => [x * 0.88, shoulderHeights[index], z * 0.89]),
    [...ridge],
  ];
  const sides = outline.length;
  const faces: Triple[] = [];
  for (let side = 0; side < sides; side++) {
    const next = (side + 1) % sides;
    faces.push([side, side + sides, next + sides], [side, next + sides, next],
      [sides * 2, next + sides, side + sides]);
  }
  for (let side = 1; side < sides - 1; side++) faces.push([0, side, side + 1]);
  const shell = mesh(root, "mouse_shell", { at, positions, faces, color: "metal_0" });
  paint(shell, "metal_2", ({ normal }) => normal[1] > 0.5);
  smooth(shell, ({ normal }) => normal[1] > -0.5);

  const frontZ = positions[sides][2];
  const frontY = shoulderHeights[0];
  const buttonHeight = (z: number) => frontY + (ridge[1] - frontY) * (z - frontZ) / (ridge[2] - frontZ);
  const seam = [-0.132, -0.025] as const;
  const seamPositions = seam.flatMap((z) => [-0.012, 0.012].map((x): Triple => [x, buttonHeight(z) + 0.011, z]));
  mesh(root, "mouse_button_split", { at, positions: seamPositions, faces: [[0, 2, 1], [1, 2, 3]], color: "metal_0" });
  box(root, "mouse_scroll_wheel", {
    at: [at[0], buttonHeight(-0.062) + 0.003, at[2] - 0.062], size: [0.053, 0.036, 0.069], color: "metal_1",
  });
}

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
  keyboard(root);
  mouse(root);
  merge(root, "computer_hardware", root.children);
  interact(root, "computer", { at: [-0.05, 0.16, 0.56], radius: 1.2 });
  fx(root, "screen", { at: [-0.05, 0.72, 0.015] });
  return root;
}
