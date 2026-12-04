import { box, interact, merge, mesh, model, type ModelNode } from "../lib/mw";

type Point = readonly [number, number, number];

function board(
  root: ModelNode, name: string, x: number, height: number,
  widths: readonly number[], accent: "water_2" | "mustard_2" | "cloth_2",
) {
  const snowboard = name === "snowboard";
  const levels = [0, 0.12, 0.37, 0.55, 0.86, 1];
  const front = 0.114;
  const back = 0.01;
  const positions = [front, back].flatMap((z) => levels.flatMap((level, index): Point[] => {
    const y = level * height + (snowboard ? 0.18 : 0);
    return [[-widths[index], y, z], [widths[index], y, z]];
  }));
  const offset = levels.length * 2;
  const faces: Point[] = [];
  for (let a = 0; a < offset - 2; a += 2) {
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    faces.push(
      [a, b, d], [a, d, c], [a + offset, d + offset, b + offset], [a + offset, c + offset, d + offset],
      [a, c, c + offset], [a, c + offset, a + offset], [b, d + offset, d], [b, b + offset, d + offset],
    );
  }
  faces.push([0, offset, 1], [1, offset, offset + 1],
    [offset - 2, offset - 1, 2 * offset - 2], [offset - 1, 2 * offset - 1, 2 * offset - 2]);
  const deck = mesh(root, name, { at: [x, 0, 0], positions, faces, color: snowboard ? "water_1" : "paper_3" });
  for (const face of deck.faces.slice(16, 24)) face.finish = { swatch: accent };
  for (const [index, y] of [height * 0.32, height * 0.67].entries()) {
    if (snowboard) {
      box(root, `binding_${index}`, { at: [x + 0.025, y + 0.18, 0.132], size: [0.3, 0.19, 0.13], color: "metal_0" });
      box(root, `strap_${index}`, { at: [x + 0.025, y + 0.207, 0.211], size: [0.21, 0.102, 0.065], color: "metal_2" });
    } else {
      box(root, `${name}_peg_${index}`, { at: [x + (index === 0 ? 0.21 : -0.21), y, 0.07], size: [0.16, 0.15, 0.2], color: "wood_3" });
    }
  }
}

export function build() {
  const root = model("wall_surfboards");
  board(root, "tourer", -0.66, 2.44, [0.11, 0.23, 0.3, 0.29, 0.16, 0.036], "water_2");
  board(root, "shortboard", 0.0, 2.16, [0.078, 0.21, 0.27, 0.24, 0.13, 0.032], "mustard_2");
  board(root, "snowboard", 0.6, 2.02, [0.12, 0.245, 0.215, 0.215, 0.244, 0.155], "cloth_2");
  merge(root, "mounted_boards", root.children);
  interact(root, "wall_surfboards", { at: [0, 0.81, 0.43], radius: 1.2 });
  return root;
}
