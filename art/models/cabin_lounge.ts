import { box, colliderBox, cylinder, fx, merge, model, paint, tile, type Params } from "../lib/mw";

function armchair() {
  const root = model("armchair");
  for (const [side, x] of [-0.56, 0.56].entries()) {
    for (const [end, z] of [-0.42, 0.42].entries()) {
      box(root, `post_${side}_${end}`, { at: [x, 0, z], size: [0.2, 0.84, 0.2], color: "wood_2" });
    }
    box(root, `armrest_${side}`, { at: [x, 0.82, 0], size: [0.24, 0.16, 1.07], color: "wood_3" });
  }
  box(root, "seat_frame", { at: [0, 0.33, 0.02], size: [1.13, 0.18, 0.95], color: "wood_2" });
  box(root, "seat_cushion", { at: [0, 0.49, 0.03], size: [0.94, 0.21, 0.9], color: "paper_3" });
  const back = box(root, "back_cushion", { at: [0, 0.54, -0.35], size: [1.1, 0.85, 0.35], color: "paper_2" });
  paint(back, "paper_3", ({ normal }) => normal[1] > 0.5 || normal[2] > 0.5);
  const pillow = box(root, "pillow", { at: [-0.093, 0.69, -0.166], size: [0.55, 0.49, 0.19], rotY: -9, color: "roof_2" });
  paint(pillow, "roof_3", ({ normal }) => normal[1] > 0.5);
  box(root, "blanket_fold", { at: [0.555, 0.97, 0.04], size: [0.3, 0.115, 0.61], color: "water_3" });
  box(root, "blanket_drape", { at: [0.686, 0.48, 0.04], size: [0.095, 0.58, 0.61], color: "water_2" });
  box(root, "blanket_hem", { at: [0.695, 0.45, 0.04], size: [0.115, 0.11, 0.61], color: "paper_2" });
  merge(root, "upholstered_armchair", root.children);
  colliderBox(root, { at: [0, 0, 0], size: [1.47, 1.08] });
  return root;
}

function stove() {
  const root = model("wood_stove");
  for (const [side, x] of [-0.35, 0.35].entries()) {
    for (const [end, z] of [-0.26, 0.26].entries()) {
      box(root, `foot_${side}_${end}`, { at: [x, 0, z], size: [0.15, 0.23, 0.15], color: "metal_1" });
    }
  }
  box(root, "firebox", { at: [0, 0.19, 0], size: [0.84, 0.81, 0.72], color: "metal_0" });
  box(root, "cast_iron_top", { at: [0, 0.96, 0], size: [0.96, 0.145, 0.79], color: "metal_1" });
  box(root, "door_rim", { at: [0, 0.31, 0.38], size: [0.73, 0.55, 0.14], color: "metal_2" });
  box(root, "firebox_opening", { at: [0.006, 0.39, 0.451], size: [0.55, 0.393, 0.043], color: "wood_0" });
  box(root, "latch", { at: [0.33, 0.58, 0.489], size: [0.19, 0.12, 0.12], color: "mustard_3" });
  const flames = [
    [-0.166, 0.43, 0.185, "emissive_0"], [-0.014, 0.449, 0.273, "emissive_2"], [0.134, 0.426, 0.19, "emissive_1"],
  ] as const;
  for (const [index, [x, y, height, color]] of flames.entries()) {
    box(root, `flame_${index}`, { at: [x, y, 0.475], size: [0.137, height, 0.037], color });
  }
  cylinder(root, "flue", { at: [0, 1.07, -0.158], radius: 0.143, height: 1.59, sides: 8, color: "metal_0" });
  for (const [index, y] of [1.12, 1.53, 2.48].entries()) {
    cylinder(root, `flue_collar_${index}`, { at: [0, y, -0.158], radius: 0.177, height: 0.145, sides: 8, color: "metal_1" });
  }
  merge(root, "cast_iron_stove", root.children);
  colliderBox(root, { at: [0, 0, 0.08], size: [0.96, 0.89] });
  fx(root, "stove", { at: [0, 0.56, 0.52] });
  return root;
}

function suitcase() {
  const root = model("suitcase");
  const body = box(root, "travel_case", { size: [1.0, 0.58, 0.42], color: "wood_2" });
  tile(body, "planks", ({ normal }) => Math.abs(normal[2]) > 0.5);
  box(root, "lid", { at: [0, 0.48, 0], size: [1.03, 0.13, 0.445], color: "wood_3" });
  for (const [side, x] of [-0.32, 0.32].entries()) {
    box(root, `strap_${side}`, { at: [x, 0.017, 0], size: [0.125, 0.61, 0.464], color: "wood_0" });
    box(root, `clasp_${side}`, { at: [x, 0.402, 0.246], size: [0.147, 0.156, 0.087], color: "metal_2" });
  }
  box(root, "handle", { at: [0, 0.597, 0], size: [0.29, 0.13, 0.144], color: "wood_0" });
  const stickers = [[-0.135, 0.21, "cloth_2"], [0.11, 0.115, "water_3"]] as const;
  for (const [index, [x, y, color]] of stickers.entries()) {
    box(root, `sticker_${index}`, { at: [x, y, 0.221], size: [0.147, 0.137, 0.03], color });
  }
  merge(root, "packed_suitcase", root.children);
  colliderBox(root, { at: [0, 0, 0], size: [1.03, 0.46] });
  return root;
}

export function build(p: Params) {
  if (p.kind === 1) return stove();
  if (p.kind === 2) return suitcase();
  return armchair();
}
