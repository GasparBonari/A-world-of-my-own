import { model, box, paint, jitter, colliderBox, interact, rng, type Params } from "../lib/mw";

export function build(p: Params) {
  const r = rng(p.seed ?? 1);
  const length = p.length ?? 1.8;
  const root = model("bench");

  const seat = box(root, "seat", { size: [length, 0.15, 0.45], at: [0, 0.45, 0], color: "wood_2" });
  paint(seat, "wood_3", (face) => face.normal[1] > 0.5);
  jitter(seat, r, 0.02);

  for (const side of [-1, 1]) {
    const x = side * (length / 2 - 0.15);
    box(root, side < 0 ? "leg_l" : "leg_r", { size: [0.15, 0.46, 0.4], at: [x, 0, 0], color: "wood_1" });
  }

  colliderBox(root, { at: [0, 0, 0], size: [length, 0.45] });
  interact(root, "bench", { at: [0, 0.6, 0.5], radius: 1 });
  return root;
}
