// art/models/ski_lift_cable.ts: one metre of haul rope along −Z from the origin, laid end to end along the sagging
// line at runtime (scaled to each piece's length).
import { box, model } from "../lib/mw";

export function build() {
  const root = model("ski_lift_cable");
  box(root, "rope", { at: [0, 0, -0.5], size: [0.14, 0.14, 1], color: "metal_0" });
  return root;
}
