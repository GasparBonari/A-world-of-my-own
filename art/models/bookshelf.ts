import { box, colliderBox, interact, merge, model, rng, tile, type Params } from "../lib/mw";

export function build(p: Params) {
  const root = model("bookshelf");
  const random = rng(p.seed ?? 1);
  const spines = ["roof_2", "mustard_2", "cloth_2", "pine_3", "wood_3", "water_2"] as const;
  for (const [index, x] of [-0.76, 0.76].entries()) {
    const side = box(root, `upright_${index}`, { at: [x, 0, 0], size: [0.17, 2.67, 0.55], color: "wood_2" });
    tile(side, "planks", ({ normal }) => Math.abs(normal[0]) > 0.5, { rotate: 90 });
  }
  box(root, "backing", { at: [0, 0.06, -0.23], size: [1.39, 2.56, 0.125], color: "wood_0" });
  for (const [row, y] of [0.09, 0.73, 1.36, 1.98, 2.59].entries()) {
    box(root, `shelf_${row}`, { at: [0, y, 0.02], size: [1.66, 0.13, 0.61], color: "wood_3" });
  }
  for (const [row, y] of [0.86, 1.49, 2.11].entries()) {
    let edge = -0.62;
    for (let i = 0; i < (row === 1 ? 5 : 8); i++) {
      const width = random.range(0.125, 0.152);
      const height = random.range(0.28, 0.43);
      const x = edge + width / 2;
      const z = random.range(0.07, 0.13);
      box(root, `book_${row}_${i}`, { at: [x, y, z], size: [width, height, 0.24], color: random.pick(spines) });
      box(root, `book_label_${row}_${i}`, {
        at: [x, y + height * 0.6, z + 0.119], size: [width * 0.72, 0.055, 0.035], color: "paper_2",
      });
      edge += width + 0.022;
    }
  }
  for (const [index, x] of [-0.32, 0.32].entries()) {
    box(root, `archive_${index}`, { at: [x, 0.22, 0.045], size: [0.57, 0.36, 0.41], color: index ? "mustard_1" : "cloth_1" });
    box(root, `archive_lid_${index}`, { at: [x, 0.52, 0.045], size: [0.61, 0.095, 0.44], color: index ? "wood_2" : "cloth_2" });
    box(root, `archive_pull_${index}`, { at: [x, 0.376, 0.255], size: [0.2, 0.085, 0.065], color: "paper_2" });
  }
  merge(root, "shelving_and_books", root.children);
  colliderBox(root, { at: [0, 0, 0.015], size: [1.69, 0.62] });
  interact(root, "bookshelf", { at: [0, 1.35, 0.48], radius: 1.2 });
  return root;
}
