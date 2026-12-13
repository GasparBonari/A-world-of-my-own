// art/models/ski_lift_chair.ts: a three-seat chair on its hanger. Params: drop (footrest to the top of the grip).
// The seat faces +Z; the grip rides the cable at the top.
import { box, model, paint, strut, type Params } from "../lib/mw";

export function build(p: Params) {
  const drop = p.drop ?? 1.9;
  const root = model("ski_lift_chair");
  const halfWidth = 0.72;
  const seatY = 0.42;
  const barY = 1.05;

  box(root, "grip", { at: [0, drop - 0.26, 0.02], size: [0.125, 0.26, 0.42], color: "metal_0" });
  strut(root, "hanger", { from: [0, drop - 0.24, 0.02], to: [0, barY, -0.1], radius: 0.07, sides: 4, color: "metal_1" });
  strut(root, "back_bar", { from: [-halfWidth, barY, -0.1], to: [halfWidth, barY, -0.1], radius: 0.07, sides: 4, color: "metal_1" });
  for (const [index, x] of [-halfWidth, halfWidth].entries()) {
    strut(root, `side_bar_${index}`, { from: [x, barY, -0.1], to: [x, seatY, 0.05], radius: 0.07, sides: 4, color: "metal_1" });
    strut(root, `foot_bar_${index}`, { from: [x * 0.8, seatY, 0.5], to: [x * 0.8, 0.07, 0.62], radius: 0.06, sides: 4, color: "metal_1" });
  }

  const seat = box(root, "seat", { at: [0, seatY, 0.23], size: [2 * halfWidth, 0.13, 0.56], color: "mustard_2" });
  paint(seat, "mustard_3", ({ normal }) => normal[1] > 0.5);
  paint(seat, "metal_1", ({ normal }) => normal[1] < -0.5);
  const back = box(root, "backrest", { at: [0, seatY + 0.13, -0.04], size: [2 * halfWidth, 0.46, 0.12], color: "mustard_2" });
  paint(back, "mustard_1", ({ normal }) => normal[2] < -0.5);
  box(root, "footrest", { at: [0, 0, 0.62], size: [1.3, 0.13, 0.16], color: "metal_0" });
  return root;
}
