import { box, merge, model, paint, smooth, sphere, strut, type Params } from "../lib/mw";

export function build({ pose = 0 }: Params) {
  const root = model("deer");
  const body = smooth(sphere(root, "flanks", { radius: 0.43, squash: 0.85, at: [0, 0.74, -0.17], color: "wood_2" }));
  body.scale = [0.84, 1, 1.76];
  paint(body, "paper_2", ({ normal }) => normal[1] < -0.55);
  paint(body, "wood_3", ({ normal }) => normal[1] > 0.4);
  const rump = smooth(sphere(root, "rump", { radius: 0.28, at: [0, 0.91, -0.63], color: "wood_3" }));
  rump.scale = [0.88, 0.84, 0.8];
  const tail = smooth(sphere(root, "tail", { radius: 0.16, squash: 0.74, at: [0, 1.04, -0.85], color: "paper_2" }));
  tail.scale = [0.75, 1, 1.28];

  const headY = pose ? 1.49 : 0.24;
  const headZ = pose ? 0.71 : 1.03;
  const neck = strut(root, "neck", {
    from: [0, 1.07, 0.34], to: [0, headY + 0.15, headZ - 0.09], radius: 0.21, sides: 6, color: "wood_2",
  });
  smooth(paint(neck, "paper_2", ({ normal }) => normal[2] > 0.6));
  const head = smooth(sphere(root, "head", { radius: 0.23, squash: 0.79, at: [0, headY, headZ], color: "wood_3" }));
  head.scale = [0.86, 1, 1.25];
  box(root, "muzzle", { size: [0.25, 0.19, 0.33], at: [0, headY - 0.04, headZ + 0.23], color: "paper_2" });
  box(root, "nose", { size: [0.19, 0.13, 0.13], at: [0, headY + 0.02, headZ + 0.40], color: "log_0" });

  for (const side of [-1, 1]) {
    box(root, "eye", { size: [0.125, 0.125, 0.125], at: [side * 0.16, headY + 0.19, headZ + 0.09], color: "log_0" });
    strut(root, "ear", { from: [side * 0.12, headY + 0.24, headZ - 0.13], to: [side * 0.36, headY + 0.32, headZ - 0.26],
      radius: 0.11, sides: 4, color: "wood_3" });
    const fork = [side * 0.34, headY + 0.64, headZ - (pose ? 0.25 : 0.44)] as const;
    strut(root, "antler", { from: [side * 0.11, headY + 0.28, headZ - 0.04], to: fork,
      radius: 0.07, sides: 3, color: "paper_1" });
    strut(root, "antler_tip", { from: fork, to: [side * 0.42, headY + 0.89, fork[2] - 0.18],
      radius: 0.063, sides: 3, color: "paper_2" });
    strut(root, "antler_tine", { from: fork, to: [side * 0.32, headY + 0.82, fork[2] + 0.2],
      radius: 0.063, sides: 3, color: "paper_2" });

    for (const fore of [-1, 1]) {
      const z = fore * 0.48 - 0.13;
      const swing = pose * fore * 0.31 + (pose ? side * 0.09 : 0.05 * side);
      const hoofY = pose * side * fore > 0 ? 0.23 : 0;
      const knee = [side * 0.26, 0.49 + hoofY, z + swing * 0.7 - 0.1] as const;
      strut(root, "upper_leg", { from: [side * 0.25, 1.02, z], to: knee, radius: 0.12, sides: 4, color: "wood_2" });
      strut(root, "lower_leg", { from: knee, to: [side * 0.27, hoofY + 0.13, z + swing],
        radius: 0.082, sides: 4, color: "wood_1" });
      box(root, "hoof", { size: [0.175, 0.14, 0.21], at: [side * 0.27, hoofY, z + swing + 0.025], color: "log_0" });
    }
  }
  merge(root, "deer_mesh", root.children);
  return root;
}
