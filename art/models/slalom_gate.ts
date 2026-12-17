// art/models/slalom_gate.ts: a giant-slalom gate on the snowboard run (8.4b). Two poles carry a fabric panel
// that faces the rider, who travels toward −Z. Params: tint, 0 for red and 1 for blue; a course alternates them.
import { box, cylinder, merge, model, smooth, sphere, type Params } from "../lib/mw";

const spacing = 1.0;
const poleHeight = 1.85;
const poleRadius = 0.07;
const panelBottom = 0.94;
const stripeBottom = 1.25;
const stripeTop = 1.375;
const panelTop = 1.75;
const panelDepth = 0.05;

export function build(p: Params) {
  const blue = p.tint === 1;
  const root = model(blue ? "slalom_gate_blue" : "slalom_gate_red");
  const fabric = blue ? "cloth_2" : "roof_2";
  const pole = blue ? "cloth_1" : "roof_1";

  for (const [index, x] of [-spacing / 2, spacing / 2].entries()) {
    // Each pole is pushed into a small heap of packed snow on a dark rubber hinge.
    smooth(sphere(root, `mound_${index}`, { at: [x, 0, 0], radius: 0.24, squash: 0.32, color: "snow_3" }));
    cylinder(root, `hinge_${index}`, { at: [x, 0.05, 0], radius: poleRadius + 0.02, height: 0.22, sides: 6, color: "metal_0" });
    cylinder(root, `pole_${index}`, { at: [x, 0.27, 0], radius: poleRadius, height: poleHeight - 0.37, sides: 6, color: pole });
    cylinder(root, `tip_${index}`, { at: [x, poleHeight - 0.1, 0], radius: poleRadius, height: 0.1, sides: 6, color: "metal_0" });
  }

  // The panel wraps the poles in sleeves, with a cream band across its middle that both sides show.
  const width = spacing + 2 * poleRadius + 0.04;
  box(root, "panel_low", { at: [0, panelBottom, 0], size: [width, stripeBottom - panelBottom, panelDepth], color: fabric });
  box(root, "panel_band", { at: [0, stripeBottom, 0], size: [width, stripeTop - stripeBottom, panelDepth], color: "paper_3" });
  box(root, "panel_high", { at: [0, stripeTop, 0], size: [width, panelTop - stripeTop, panelDepth], color: fabric });

  merge(root, "gate", root.children.slice());
  return root;
}
