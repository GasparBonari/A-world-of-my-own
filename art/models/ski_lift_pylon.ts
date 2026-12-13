// art/models/ski_lift_pylon.ts: a ski lift tower. Params: height (footing base to cable), gauge (line spacing).
// The crossarm runs along X, and the cable rests on the sheave trains at each end.
import { box, colliderCircle, cylinder, model, paint, strut, type Params } from "../lib/mw";

export function build(p: Params) {
  const height = p.height ?? 8;
  const gauge = p.gauge ?? 3.2;
  const root = model("ski_lift_pylon");

  const footing = box(root, "footing", { size: [1.3, 0.6, 1.3], color: "stone_2" });
  paint(footing, "stone_3", ({ normal }) => normal[1] > 0.5);
  cylinder(root, "tower", { at: [0, 0.6, 0], radius: 0.32, radiusTop: 0.22, height: height - 0.05, sides: 8, color: "metal_1" });
  // Rungs up the side facing the line's −Z end.
  strut(root, "ladder", { from: [0, 0.8, -0.34], to: [0, height - 0.9, -0.26], radius: 0.07, sides: 4, color: "metal_0" });

  const armY = height + 0.28;
  // The overhead arm clears the seats at the change in grade. Its brackets meet the rope from inside.
  box(root, "crossarm", { at: [0, armY, 0], size: [gauge - 0.3, 0.26, 0.36], color: "metal_2" });
  box(root, "cap", { at: [0, armY + 0.26, 0], size: [0.6, 0.22, 0.6], color: "roof_1" });
  for (const [index, x] of [0.26 - gauge / 2, gauge / 2 - 0.26].entries()) {
    box(root, `sheave_arm_${index}`, { at: [x, height - 0.14, 0], size: [0.18, 0.43, 0.18], color: "metal_1" });
    const train = box(root, `sheaves_${index}`, { at: [x, height - 0.15, 0], size: [0.38, 0.15, 0.6], color: "metal_0" });
    paint(train, "metal_2", ({ normal }) => Math.abs(normal[0]) > 0.5);
  }
  colliderCircle(root, { at: [0, 0, 0], radius: 0.65 });
  return root;
}
