import { box, colliderBox, group, merge, mesh, model, uprightBoard, type BoardArt } from "../lib/mw";

// Leave a diagonal of bare cream deck between the nose and tail colours.
const colorBlocks: BoardArt = ({ x, y }) => {
  const diagonal = y - 0.85 * x;
  if (diagonal > 1.43) return "water_1";
  if (diagonal < 0.80) return "water_3";
  if (diagonal < 1.00) return "water_2";
};

// Two one-texel pinlines either side of the stringer, running the board's length.
const doubleStripe: BoardArt = ({ x }) => Math.abs(x) > 1 / 16 && Math.abs(x) < 2 / 16 ? "roof_2" : undefined;

export function build() {
  const root = model("beach_gear");
  for (const { style, at, rotY, length, art, lean } of [
    { style: "midlength", at: [-1.22, 0, 0.3], rotY: -19, length: 2.28, art: colorBlocks, lean: -0.13 },
    { style: "shortboard", at: [-0.38, 0, 0.15], rotY: 15, length: 1.83, art: doubleStripe, lean: 0.13 },
  ] as const) {
    const mount = group(root, `${style}_mount`, { at, rotY });
    uprightBoard(mount, style, { style, length, art, artSides: "both", lean });
    colliderBox(mount, { at: [0, 0, lean * length / 2], size: [0.64, 0.42] });
  }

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
