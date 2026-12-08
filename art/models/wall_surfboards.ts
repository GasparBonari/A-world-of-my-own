import { box, interact, merge, model, uprightBoard } from "../lib/mw";

export function build() {
  const root = model("wall_surfboards");
  for (const { style, x, length, accent } of [
    { style: "midlength", x: -0.66, length: 2.44, accent: "water_2" },
    { style: "shortboard", x: 0, length: 1.86, accent: "mustard_2" },
  ] as const) {
    uprightBoard(root, style, { style, length, accent, at: [x, 0, 0.075] });
    for (const [index, level] of [0.32, 0.67].entries()) {
      box(root, `${style}_peg_${index}`, {
        at: [x + (index === 0 ? 0.21 : -0.21), length * level, 0.035], size: [0.15, 0.14, 0.13], color: "wood_3",
      });
    }
  }
  const snowboard = { x: 0.61, lift: 0.18, length: 1.82 };
  uprightBoard(root, "snowboard", {
    style: "snowboard", length: snowboard.length, accent: "cloth_2", at: [snowboard.x, snowboard.lift, 0.065],
  });
  for (const [index, level] of [0.31, 0.63].entries()) {
    const y = snowboard.lift + snowboard.length * level;
    box(root, `binding_${index}`, { at: [snowboard.x, y, 0.16], size: [0.29, 0.19, 0.13], color: "metal_0" });
    box(root, `strap_${index}`, { at: [snowboard.x, y + 0.036, 0.225], size: [0.21, 0.12, 0.082], color: "metal_2" });
  }
  merge(root, "mounted_boards", root.children);
  interact(root, "wall_surfboards", { at: [0, 0.81, 0.43], radius: 1.2 });
  return root;
}
