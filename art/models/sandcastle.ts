import { box, cone, cylinder, interact, model, pickup, strut, type ModelNode } from "../lib/mw";

function tower(parent: ModelNode, name: string, x: number, z: number, height: number, roof: boolean) {
  cylinder(parent, `${name}_wall`, { at: [x, 0.1, z], radius: 0.14, radiusTop: 0.12, height, sides: 5, color: "sand_2" });
  if (roof) cone(parent, `${name}_roof`, { at: [x, 0.1 + height, z], radius: 0.16, height: 0.18, sides: 5, color: "sand_3" });
}

/**
 * A bucket-built sandcastle on the main beach (10.8), about twice life size. Walking into it knocks it flat; the
 * runtime then shows the ruin, then the half-rebuilt keep, then the whole castle again. The packed-sand base stays.
 */
export function build() {
  const root = model("sandcastle");
  cylinder(root, "base", { radius: 0.72, radiusTop: 0.6, height: 0.1, sides: 6, color: "sand_1" });

  const standing = pickup(root, "castle", {});
  box(standing, "keep", { at: [0, 0.1, -0.05], size: [0.56, 0.34, 0.5], color: "sand_2" });
  for (const [index, [x, z]] of [[-0.21, -0.23], [0.21, -0.23], [-0.21, 0.13], [0.21, 0.13]].entries()) {
    box(standing, `merlon_${index}`, { at: [x, 0.44, z], size: [0.12, 0.1, 0.12], color: "sand_3" });
  }
  tower(standing, "left_tower", -0.38, 0.26, 0.42, true);
  tower(standing, "right_tower", 0.38, 0.26, 0.42, true);
  strut(standing, "flagpole", { from: [0, 0.44, -0.05], to: [0, 0.8, -0.05], radius: 0.015, sides: 4, color: "wood_3" });
  box(standing, "flag", { at: [0.08, 0.68, -0.05], size: [0.15, 0.1, 0.02], color: "mustard_2" });

  const half = pickup(root, "castle_half", {});
  box(half, "half_keep", { at: [0, 0.1, -0.05], size: [0.56, 0.18, 0.5], color: "sand_2" });
  tower(half, "half_tower", -0.38, 0.26, 0.24, false);

  const ruin = pickup(root, "castle_ruin", {});
  for (const [index, [x, z, radius]] of [[-0.18, -0.08, 0.24], [0.22, 0.05, 0.2], [-0.32, 0.3, 0.16]].entries()) {
    cylinder(ruin, `slump_${index}`, { at: [x, 0.1, z], radius, radiusTop: radius * 0.5, height: 0.1, sides: 5, color: "sand_2" });
  }
  box(ruin, "fallen_flag", { at: [0.42, 0.1, -0.3], size: [0.15, 0.02, 0.1], rotY: 30, color: "mustard_2" });

  // "Knock it over": at the castle, so walking into it and asking do the same thing.
  interact(root, "sandcastle", { at: [0, 0.6, 0], radius: 1.4 });
  return root;
}
