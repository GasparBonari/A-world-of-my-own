import { box, merge, model, paint, smooth, sphere, strut, type Params } from "../lib/mw";

export function build({ pose = 0 }: Params) {
  const root = model("mountain_goat");
  const torso = smooth(sphere(root, "coat", { radius: 0.44, at: [0, 0.49, -0.13], color: "paper_2" }));
  torso.scale = [0.91, 0.87, 1.65];
  paint(torso, "paper_3", ({ normal }) => normal[1] > 0);
  const withers = smooth(sphere(root, "mane", { radius: 0.38, at: [0, 0.66, 0.26], color: "paper_3" }));
  withers.scale = [0.99, 1, 0.88];
  smooth(sphere(root, "tail", { radius: 0.15, squash: 0.76, at: [0, 1.05, -0.73], color: "paper_2" }));

  const headY = pose < 0 ? 0.98 : 1.13;
  const headZ = pose < 0 ? 0.69 : 0.56;
  const head = smooth(sphere(root, "head", { radius: 0.26, squash: 0.88, at: [0, headY, headZ], color: "paper_2" }));
  head.scale = [0.83, 1, 1.12];
  paint(head, "paper_3", ({ normal }) => normal[1] > 0);
  box(root, "muzzle", { size: [0.26, 0.18, 0.23], at: [0, headY + 0.06, headZ + 0.24], color: "paper_1" });
  box(root, "nose", { size: [0.19, 0.12, 0.125], at: [0, headY + 0.11, headZ + 0.36], color: "rock_0" });
  strut(root, "beard", { from: [0, headY + 0.14, headZ + 0.22], to: [0, headY - 0.24, headZ + 0.12],
    sides: 4, radius: 0.11, color: "paper_3" });
  for (const side of [-1, 1]) {
    box(root, "eye", { size: [0.125, 0.125, 0.125], at: [side * 0.18, headY + 0.22, headZ + 0.09], color: "log_0" });
    strut(root, "ear", { from: [side * 0.14, headY + 0.27, headZ - 0.08], to: [side * 0.36, headY + 0.31, headZ - 0.16],
      sides: 4, radius: 0.095, color: "paper_1" });
    const bend = [side * 0.16, headY + 0.59, headZ - 0.24] as const;
    strut(root, "horn", { from: [side * 0.115, headY + 0.35, headZ - 0.07], to: bend,
      sides: 5, radius: 0.083, color: "rock_0" });
    strut(root, "horn_tip", { from: bend, to: [side * 0.16, headY + 0.69, headZ - 0.42],
      sides: 4, radius: 0.064, color: "rock_1" });

    for (const fore of [-1, 1]) {
      const z = fore * 0.5 - 0.10;
      const reach = pose * fore * 0.24;
      const hoofY = pose * fore > 0 ? 0.18 : 0;
      const knee = [side * 0.25, 0.34 + hoofY, z + reach / 2 - 0.06] as const;
      strut(root, "upper_leg", { from: [side * 0.24, 0.79, z], to: knee, radius: 0.13, sides: 5, color: "paper_2" });
      strut(root, "lower_leg", { from: knee, to: [side * 0.26, hoofY + 0.14, z + reach],
        radius: 0.09, sides: 4, color: "paper_1" });
      box(root, "hoof", { size: [0.19, 0.15, 0.24], at: [side * 0.26, hoofY, z + reach + 0.02], color: "rock_0" });
    }
  }
  merge(root, "goat_mesh", root.children);
  return root;
}
