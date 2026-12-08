import { box, merge, model, paint, smooth, sphere, strut, type Params } from "../lib/mw";

export function build({ pose = 0 }: Params) {
  const root = model("rabbit");
  const headY = pose ? 0.39 : 0.19;
  const headZ = pose < 0 ? 0.37 : 0.4;
  const body = smooth(sphere(root, "body", {
    radius: 0.30, squash: 0.72, at: [0, 0.09, -0.07], color: "wood_3",
  }));
  body.scale = [0.92, 1, pose < 0 ? 1.35 : 1.18];
  paint(body, "paper_2", ({ normal }) => normal[1] < -0.4);
  const head = smooth(sphere(root, "head", {
    radius: 0.21, at: [0, headY, headZ - 0.09], color: "paper_2",
  }));
  head.scale = [0.99, 0.9, 1];
  paint(head, "wood_3", ({ normal }) => normal[1] > 0.1);
  smooth(sphere(root, "tail", { radius: 0.14, squash: 0.8, at: [0, 0.24, -0.42], color: "paper_3" }));
  box(root, "nose", { size: [0.125, 0.125, 0.14], at: [0, headY + 0.09, headZ + 0.11], color: "wood_1" });

  for (const side of [-1, 1]) {
    box(root, "eye", { size: [0.125, 0.125, 0.125], at: [side * 0.15, headY + 0.16, headZ + 0.025], color: "log_0" });
    const ear = strut(root, "ear", {
      from: [side * 0.09, headY + 0.31, headZ - 0.12],
      to: [side * 0.16, headY + (pose < 0 ? 0.55 : 0.72), headZ - (pose < 0 ? 0.45 : 0.24)],
      sides: 4, radius: 0.105, roll: 45, color: "paper_2",
    });
    paint(ear, "skin_2", ({ normal }) => normal[2] > 0.5);
    box(root, "forepaw", { size: [0.13, 0.18, 0.23], at: [side * 0.14, pose > 0 ? 0.12 : 0, pose < 0 ? 0.32 : 0.16],
      color: "paper_2" });
    box(root, "hindpaw", { size: [0.18, 0.16, 0.32], at: [side * 0.21, 0, pose < 0 ? -0.35 : -0.09], color: "wood_3" });
  }
  merge(root, "fur", root.children);
  return root;
}
