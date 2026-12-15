import { colliderCircle, interact, model, paint, strut, type ModelNode } from "../lib/mw";

/**
 * A sea-glass bottle washed up on its side with a rolled note inside (10.8). It is drawn about twice life size so it
 * reads at 16 texels per metre: the pale band is the note seen through the glass, the cork points up the beach.
 */
export function build() {
  const root = model("bottle");
  const y = 0.1;
  const glass = [
    strut(root, "body", { from: [-0.24, y, 0], to: [0.08, y + 0.01, 0], radius: 0.1, sides: 6, roll: 30, color: "water_2" }),
    strut(root, "shoulder", { from: [0.07, y + 0.01, 0], to: [0.15, y + 0.02, 0], radius: 0.075, sides: 6, roll: 30, color: "water_2" }),
    strut(root, "neck", { from: [0.14, y + 0.02, 0], to: [0.28, y + 0.04, 0], radius: 0.042, sides: 6, roll: 30, color: "water_2" }),
  ];
  // The glass catches the sky on top and darkens into the sand below.
  for (const part of glass) {
    paint(part, "water_3", ({ normal }) => normal[1] > 0.3);
    paint(part, "water_1", ({ normal }) => normal[1] < -0.3);
  }
  strut(root, "note", { from: [-0.17, y, 0], to: [-0.03, y + 0.005, 0], radius: 0.104, sides: 6, roll: 30, color: "paper_3" });
  strut(root, "lip", { from: [0.26, y + 0.04, 0], to: [0.29, y + 0.04, 0], radius: 0.052, sides: 6, roll: 30, color: "water_3" });
  strut(root, "cork", { from: [0.29, y + 0.04, 0], to: [0.35, y + 0.045, 0], radius: 0.036, sides: 6, roll: 30, color: "wood_2" });
  settle(root);

  colliderCircle(root, { at: [0, 0, 0], radius: 0.2 });
  // "Open the bottle": beside it at hand height, so the reach pose bends toward the sand.
  interact(root, "bottle", { at: [0, 0.5, 0], radius: 1.4 });
  return root;
}

/** Rests the parts on the ground plane: the validator needs the lowest point at y = 0. */
function settle(root: ModelNode) {
  const low = Math.min(...root.children.flatMap(({ faces }) => faces.flatMap(({ vertices }) => vertices.map(({ y }) => y))));
  for (const part of root.children) part.at = [part.at[0], part.at[1] - low, part.at[2]];
}
