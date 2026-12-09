// art/models/campervan.ts: two-tone retro campervan with a loaded roof rack.
// Length runs along X with the nose at +X, so the default view sees the sliding-door side and the front.
import { box, colliderBox, merge, model, strut, tile, uprightBoard, type BoardArt, type ModelNode } from "../lib/mw";

const halfLength = 2.25;
const halfWidth = 0.95;
const wheelRadius = 0.36;
const proud = 0.011;

type Side = 1 | -1;

// Broad diagonal bands stay legible on the roof at diorama scale.
const roofBoardArt: BoardArt = ({ x, y }) => {
  const stripe = y - 0.9 * x;
  if (stripe < 0.59) return "water_1";
  if (stripe < 0.82) return "water_2";
  if (stripe > 0.94 && stripe < 1.15) return "mustard_2";
};

function wheel(root: ModelNode, name: string, x: number, side: Side) {
  const inner = side * 0.72;
  const outer = side * (halfWidth + 0.03);
  strut(root, `${name}_tyre`, {
    from: [x, wheelRadius, inner], to: [x, wheelRadius, outer], radius: wheelRadius, sides: 8, color: "metal_0",
  });
  strut(root, `${name}_hub`, {
    from: [x, wheelRadius, outer], to: [x, wheelRadius, outer + side * 0.025], radius: 0.17, sides: 8, color: "paper_3",
  });
}

function sideWindows(root: ModelNode, side: Side) {
  const z = side * (halfWidth - 0.02 + proud);
  const panes = [[1.55, 0.6], [0.66, 0.78], [-0.24, 0.78], [-1.14, 0.78], [-1.86, 0.44]] as const;
  for (const [index, [x, width]] of panes.entries()) {
    box(root, `window_${side > 0 ? "r" : "l"}_${index}`, { size: [width, 0.52, 0.02], at: [x, 1.44, z], color: "cloth_1" });
  }
  // Drawn curtains in the living-area windows.
  for (const [index, x] of [-0.48, -1.38].entries()) {
    box(root, `curtain_${side > 0 ? "r" : "l"}_${index}`, {
      size: [0.24, 0.52, 0.02], at: [x, 1.44, z + side * 0.022], color: "mustard_2",
    });
  }
  box(root, `mirror_${side > 0 ? "r" : "l"}`, { size: [0.13, 0.18, 0.18], at: [1.98, 1.36, side * (halfWidth + 0.09)], color: "metal_1" });
}

export function build() {
  const root = model("campervan");
  const L = halfLength;
  const W = halfWidth;

  for (const x of [-1.45, 1.45]) {
    for (const side of [1, -1] as const) wheel(root, `wheel_${x > 0 ? "front" : "rear"}_${side > 0 ? "r" : "l"}`, x, side);
  }
  box(root, "chassis", { size: [3.9, 0.22, 1.5], at: [0, 0.2, 0], color: "metal_0" });
  box(root, "lower_body", { size: [2 * L, 0.86, 2 * W], at: [0, 0.4, 0], color: "leaf_3" });
  for (const x of [-1.45, 1.45]) {
    box(root, `wheel_arch_${x > 0 ? "front" : "rear"}`, { size: [0.98, 0.42, 2 * W + 0.02], at: [x, 0.4, 0], color: "metal_0" });
  }
  box(root, "belt", { size: [2 * L + 0.04, 0.13, 2 * W + 0.04], at: [0, 1.2, 0], color: "leaf_2" });
  box(root, "upper_body", { size: [2 * L - 0.06, 0.84, 2 * W - 0.04], at: [0, 1.33, 0], color: "paper_3" });
  box(root, "roof", { size: [2 * L - 0.3, 0.1, 2 * W - 0.18], at: [0, 2.17, 0], color: "paper_2" });

  // Front: split windscreen, round lights, indicators and a chrome bumper.
  const front = L - 0.03 + proud;
  for (const z of [-0.42, 0.42]) {
    box(root, `windscreen_${z > 0 ? "r" : "l"}`, { size: [0.02, 0.56, 0.78], at: [front, 1.45, z], color: "cloth_1" });
    strut(root, `headlight_${z > 0 ? "r" : "l"}`, {
      from: [L, 0.88, z * 1.52], to: [L + 0.04, 0.88, z * 1.52], radius: 0.14, sides: 8, color: "paper_3",
    });
    box(root, `indicator_${z > 0 ? "r" : "l"}`, { size: [0.03, 0.13, 0.16], at: [L + 0.005, 0.6, z * 1.57], color: "mustard_3" });
  }
  box(root, "nose_panel", { size: [0.02, 0.3, 0.86], at: [L + proud, 0.72, 0], color: "paper_3" });
  for (const x of [-L - 0.05, L + 0.05]) {
    box(root, `bumper_${x > 0 ? "front" : "rear"}`, { size: [0.16, 0.14, 2 * W + 0.06], at: [x, 0.38, 0], color: "metal_2" });
  }

  // Back: window, tail lights, plate and a spare wheel.
  const back = -L + 0.03 - proud;
  box(root, "rear_window", { size: [0.02, 0.42, 1.3], at: [back, 1.52, 0], color: "cloth_1" });
  for (const z of [-0.72, 0.72]) {
    box(root, `tail_light_${z > 0 ? "r" : "l"}`, { size: [0.03, 0.22, 0.15], at: [-L - 0.005, 0.86, z], color: "roof_2" });
  }
  box(root, "plate", { size: [0.02, 0.13, 0.38], at: [-L - proud, 0.5, 0], color: "paper_3" });
  strut(root, "spare_tyre", { from: [-L, 0.95, 0], to: [-L - 0.2, 0.95, 0], radius: 0.3, sides: 8, color: "metal_0" });
  strut(root, "spare_hub", { from: [-L - 0.2, 0.95, 0], to: [-L - 0.225, 0.95, 0], radius: 0.13, sides: 8, color: "paper_3" });

  for (const side of [1, -1] as const) sideWindows(root, side);
  box(root, "door_handle", { size: [0.18, 0.13, 0.04], at: [0.22, 1.0, W + 0.02], color: "metal_2" });
  merge(root, "body", root.children.slice());

  // Roof rack with a surfboard, a rolled sleeping bag and a crate.
  for (const x of [-1.5, 1.5]) {
    for (const z of [-0.72, 0.72]) {
      box(root, `rack_leg_${x > 0 ? "f" : "b"}_${z > 0 ? "r" : "l"}`, { size: [0.13, 0.16, 0.13], at: [x, 2.27, z], color: "metal_1" });
    }
  }
  for (const z of [-0.72, 0.72]) {
    box(root, `rack_rail_${z > 0 ? "r" : "l"}`, { size: [3.3, 0.13, 0.13], at: [0, 2.43, z], color: "metal_1" });
  }
  for (const [index, x] of [-1.5, 0, 1.5].entries()) {
    box(root, `rack_bar_${index}`, { size: [0.13, 0.13, 1.57], at: [x, 2.43, 0], color: "metal_1" });
  }
  const board = uprightBoard(root, "rack_surfboard", {
    style: "shortboard", length: 2.42, art: roofBoardArt, at: [-1.65, 2.58, 0.3],
  });
  // Lay the deck face up across the rear and middle bars, nose toward +X.
  board.rotation.set(-0.5, -0.5, -0.5, 0.5);
  strut(root, "rack_bag", { from: [-1.15, 2.73, -0.78], to: [-1.15, 2.73, -0.08], radius: 0.17, sides: 8, color: "cloth_2" });
  const crate = box(root, "rack_crate", { size: [0.62, 0.4, 0.55], at: [0.62, 2.56, -0.42], color: "wood_2" });
  tile(crate, "planks", ({ normal }) => Math.abs(normal[1]) < 0.5);
  merge(root, "roof_rack", root.children.filter(({ name }) => name.startsWith("rack_")));

  colliderBox(root, { at: [0, 0, 0], size: [2 * L + 0.3, 2 * W + 0.15] });
  return root;
}
