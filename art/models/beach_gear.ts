import { box, colliderBox, group, interact, merge, mesh, model, pickup, uprightBoard, type BoardArt } from "../lib/mw";
import { addShortboard } from "./board_surf";

// Leave a diagonal of bare cream deck between the nose and tail colours.
const colorBlocks: BoardArt = ({ x, y }) => {
  const diagonal = y - 0.85 * x;
  if (diagonal > 1.43) return "water_1";
  if (diagonal < 0.80) return "water_3";
  if (diagonal < 1.00) return "water_2";
};

export function build() {
  const root = model("beach_gear");
  const midlength = group(root, "midlength_mount", { at: [-1.22, 0, 0.3], rotY: -19 });
  uprightBoard(midlength, "midlength", { style: "midlength", length: 2.28, art: colorBlocks, artSides: "both", lean: -0.13 });
  colliderBox(midlength, { at: [0, 0, -0.1482], size: [0.64, 0.42] });

  const shortboard = pickup(root, "surfboard", { at: [-0.38, 0, 0.15], rotY: 15 });
  addShortboard(shortboard, true);
  colliderBox(shortboard, { at: [0, 0, 0.12], size: [0.64, 0.42] });

  // "Go surfing": in front of the shortboard, at hand height.
  interact(root, "surfboard", { at: [-0.3, 1, 0.85], radius: 1.4 });

  const chair = group(root, "chair", { at: [0.88, 0, -0.16], rotY: -24 });
  for (const [side, x] of [-0.43, 0.43].entries()) {
    for (const [end, z] of [-0.53, 0.43].entries()) {
      box(chair, `leg_${side}_${end}`, { at: [x, 0, z], size: [0.14, 0.45, 0.14], color: "wood_2" });
    }
    box(chair, `arm_${side}`, { at: [x, 0.53, -0.06], size: [0.16, 0.13, 0.96], color: "wood_3" });
  }
  box(chair, "seat", { at: [0, 0.34, 0.02], size: [0.78, 0.15, 0.89], color: "cloth_2" });
  for (const [side, x] of [-0.22, 0.22].entries()) {
    box(chair, `seat_stripe_${side}`, { at: [x, 0.47, 0.02], size: [0.13, 0.045, 0.89], color: "paper_3" });
  }
  const backrest = [
    [-0.37, 0.42, 0.02], [0.37, 0.42, 0.02], [0.37, 0.98, -0.42], [-0.37, 0.98, -0.42],
    [-0.37, 0.42, -0.12], [0.37, 0.42, -0.12], [0.37, 0.98, -0.56], [-0.37, 0.98, -0.56],
  ] satisfies [number, number, number][];
  mesh(chair, "backrest", { positions: backrest, color: "cloth_3", faces: [
    [0, 1, 2], [0, 2, 3], [4, 6, 5], [4, 7, 6],
    [0, 4, 5], [0, 5, 1], [3, 2, 6], [3, 6, 7],
    [0, 3, 7], [0, 7, 4], [1, 5, 6], [1, 6, 2],
  ] });
  merge(chair, "chair_joinery", chair.children);
  colliderBox(chair, { at: [0, 0, -0.06], size: [1, 1.13] });
  return root;
}
