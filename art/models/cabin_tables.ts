import { box, colliderBox, merge, model, tile, type Params } from "../lib/mw";

export function build(p: Params) {
  const sideTable = p.side === 1;
  const root = model(sideTable ? "side_table" : "coffee_table");
  const width = sideTable ? 0.79 : 1.99;
  const depth = sideTable ? 0.73 : 1.02;
  const height = sideTable ? 0.78 : 0.64;
  const edge = 0.16;
  const top = box(root, "table_top", { at: [0, height - edge, 0], size: [width, edge, depth], color: "wood_3" });
  tile(top, "planks", ({ normal }) => normal[1] > 0.5);
  for (const [side, x] of [-width / 2 + 0.135, width / 2 - 0.135].entries()) {
    for (const [end, z] of [-depth / 2 + 0.135, depth / 2 - 0.135].entries()) {
      box(root, `table_leg_${side}_${end}`, { at: [x, 0, z], size: [0.17, height - 0.12, 0.17], color: "wood_1" });
    }
  }
  box(root, "table_apron", {
    at: [0, height - 0.3, 0], size: [width - 0.11, 0.15, depth - 0.14], color: "wood_2",
  });
  if (!sideTable) {
    const covers = ["cloth_1", "roof_2", "mustard_2"] as const;
    for (const [index, color] of covers.entries()) {
      box(root, `table_book_${index}`, {
        at: [0.57, height + 0.104 * index, -0.19], size: [0.46 - 0.06 * index, 0.105, 0.4 - 0.035 * index],
        color, rotY: index * 12 - 9,
      });
    }
  }
  merge(root, "table_joinery", root.children);
  colliderBox(root, { at: [0, 0, 0], size: [width, depth] });
  return root;
}
