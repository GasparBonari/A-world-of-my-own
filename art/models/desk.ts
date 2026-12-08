import { box, colliderBox, cylinder, merge, model, paint, tile } from "../lib/mw";

export function build() {
  const root = model("desk");
  const top = box(root, "desktop", { at: [0, 0.79, 0], size: [2.7, 0.16, 0.96], color: "wood_3" });
  tile(top, "planks", ({ normal }) => normal[1] > 0.5);

  box(root, "pedestal", { at: [0.98, 0, -0.035], size: [0.62, 0.8, 0.83], color: "wood_1" });
  for (const [index, y] of [0.075, 0.31, 0.545].entries()) {
    box(root, `drawer_${index}`, { at: [0.98, y, 0.396], size: [0.59, 0.2, 0.125], color: "wood_2" });
    box(root, `pull_${index}`, { at: [0.98, y + 0.056, 0.485], size: [0.22, 0.09, 0.12], color: "mustard_3" });
  }
  for (const [index, z] of [-0.32, 0.32].entries()) {
    box(root, `leg_${index}`, { at: [-1.17, 0, z], size: [0.2, 0.8, 0.2], color: "wood_1" });
  }
  box(root, "back_rail", { at: [-0.14, 0.62, -0.35], size: [2.16, 0.2, 0.18], color: "wood_2" });

  // The mug sits clear of the lamp base behind it and the keyboard to its right, handle toward the chair.
  const mug = cylinder(root, "mug", { at: [-1.15, 0.95, 0.23], radius: 0.105, height: 0.21, sides: 8, color: "paper_3" });
  paint(mug, "wood_0", ({ normal }) => normal[1] > 0.5);
  box(root, "mug_handle", { at: [-1.15, 1.01, 0.346], size: [0.09, 0.126, 0.125], color: "paper_2" });

  merge(root, "desk_joinery", root.children);
  colliderBox(root, { at: [0, 0, 0], size: [2.7, 0.96] });
  return root;
}
