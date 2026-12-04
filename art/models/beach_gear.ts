import { box, colliderBox, group, merge, mesh, model, type ModelNode } from "../lib/mw";

function surfboard(parent: ModelNode, name: string, height: number, accent: "water_2" | "roof_2", lean: number) {
  const widths = [0.14, 0.27, 0.33, 0.29, 0.16, 0.075];
  const levels = [0, 0.18, 0.43, 0.62, 0.85, 1];
  const positions = [0.07, -0.07].flatMap((side) =>
    levels.flatMap((level, index): [number, number, number][] => {
      const w = widths[index];
      const y = level * height;
      const z = side + lean * y + 0.12 * level ** 3;
      return [[-w, y, z], [w, y, z]];
    }),
  );
  const back = widths.length * 2;
  const faces: [number, number, number][] = [];
  for (let a = 0; a < back - 2; a += 2) {
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    faces.push(
      [a, b, d], [a, d, c], [a + back, d + back, b + back], [a + back, c + back, d + back],
      [a, c, c + back], [a, c + back, a + back], [b, d + back, d], [b, b + back, d + back],
    );
  }
  faces.push([0, back, 1], [1, back, back + 1],
    [back - 2, back - 1, 2 * back - 2], [back - 1, 2 * back - 1, 2 * back - 2]);
  const board = mesh(parent, name, { positions, faces, color: "paper_3" });
  for (const face of board.faces.slice(16, 24)) face.finish = { swatch: accent };
  colliderBox(parent, { at: [0, 0, lean * height / 2], size: [0.64, 0.42] });
}

export function build() {
  const root = model("beach_gear");
  surfboard(group(root, "touring_board", { at: [-1.22, 0, 0.3], rotY: -19 }), "blue_board", 2.2, "water_2", -0.13);
  surfboard(group(root, "short_board", { at: [-0.38, 0, 0.15], rotY: 15 }), "red_board", 1.83, "roof_2", 0.13);

  const chair = group(root, "chair", { at: [0.88, 0, -0.16], rotY: -24 });
  for (const [side, x] of [-0.43, 0.43].entries()) {
    for (const [end, z] of [-0.53, 0.43].entries()) {
      box(chair, `leg_${side}_${end}`, { at: [x, 0, z], size: [0.14, 0.45, 0.14], color: "wood_2" });
    }
    box(chair, `arm_${side}`, { at: [x, 0.53, -0.06], size: [0.16, 0.13, 0.96], color: "wood_3" });
  }
  box(chair, "seat", { at: [0, 0.34, 0.02], size: [0.78, 0.15, 0.89], color: "cloth_2" });
  for (const [side, x] of [-0.22, 0.22].entries()) {
    box(chair, `seat_stripe_${side}`, { at: [x, 0.47, 0.02], size: [0.13, 0.045, 0.89], color: "paper_3" });
  }
  const backrest = [
    [-0.37, 0.42, 0.02], [0.37, 0.42, 0.02], [0.37, 0.98, -0.42], [-0.37, 0.98, -0.42],
    [-0.37, 0.42, -0.12], [0.37, 0.42, -0.12], [0.37, 0.98, -0.56], [-0.37, 0.98, -0.56],
  ] satisfies [number, number, number][];
  mesh(chair, "backrest", { positions: backrest, color: "cloth_3", faces: [
    [0, 1, 2], [0, 2, 3], [4, 6, 5], [4, 7, 6],
    [0, 4, 5], [0, 5, 1], [3, 2, 6], [3, 6, 7],
    [0, 3, 7], [0, 7, 4], [1, 5, 6], [1, 6, 2],
  ] });
  merge(chair, "chair_joinery", chair.children);
  colliderBox(chair, { at: [0, 0, -0.06], size: [1, 1.13] });
  return root;
}
