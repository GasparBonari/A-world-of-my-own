// art/models/camp_gear.ts: campsite seating and storage. Params: kind (0 log seat, 1 crate stack).
import {
  box, colliderBox, cone, cylinder, merge, model, paint, strut, tile, type ModelNode, type Params,
} from "../lib/mw";

const logSides = 8;
// Eight facets rolled half a step rest a flat face on the ground.
const logRoll = 180 / logSides;

function logSeat(root: ModelNode) {
  const radius = 0.25;
  const length = 1.55;
  const y = radius * Math.cos(Math.PI / logSides);
  const log = strut(root, "log", {
    from: [-length / 2, y, 0], to: [length / 2, y, 0], radius, sides: logSides, roll: logRoll, color: "log_2",
  });
  tile(log, "bark", ({ normal }) => Math.abs(normal[0]) < 0.5);
  paint(log, "wood_3", ({ normal }) => Math.abs(normal[0]) > 0.5);
  // A sawn stub and a flattened seat strip make it read as a seat, not a fallen trunk.
  strut(root, "stub", { from: [0.32, y + 0.1, -0.12], to: [0.4, y + 0.26, -0.3], radius: 0.07, sides: 6, color: "log_1" });
  box(root, "seat_top", { size: [1.25, 0.03, 0.26], at: [0, 2 * y - 0.01, 0], color: "wood_3" });
  merge(root, "seat", root.children.slice());
  colliderBox(root, { at: [0, 0, 0], size: [length, 0.5] });
}

function crate(root: ModelNode, name: string, size: number, at: [number, number, number], rotY: number) {
  const body = box(root, `${name}_body`, { size: [size, size, size], at, rotY, color: "wood_2" });
  tile(body, "planks", ({ normal }) => Math.abs(normal[1]) < 0.5);
  const half = size / 2 - 0.06;
  const angle = rotY * Math.PI / 180;
  for (const [index, [cx, cz]] of [[-half, -half], [half, -half], [half, half], [-half, half]].entries()) {
    const x = at[0] + cx * Math.cos(angle) + cz * Math.sin(angle);
    const z = at[2] - cx * Math.sin(angle) + cz * Math.cos(angle);
    box(root, `${name}_post_${index}`, { size: [0.13, size + 0.02, 0.13], at: [x, at[1], z], rotY, color: "wood_1" });
  }
  box(root, `${name}_lid`, { size: [size - 0.08, 0.04, size - 0.08], at: [at[0], at[1] + size, at[2]], rotY, color: "wood_3" });
}

function crateStack(root: ModelNode) {
  crate(root, "crate_low", 0.66, [0, 0, 0], 0);
  crate(root, "crate_top", 0.56, [0.03, 0.7, 0.02], 14);
  crate(root, "crate_side", 0.5, [0.68, 0, 0.12], -9);

  // An enamel kettle on the side crate.
  const kettle = [0.66, 0.55, 0.14] as const;
  cylinder(root, "kettle", { radius: 0.15, height: 0.2, sides: 8, at: kettle, color: "cloth_2" });
  cone(root, "kettle_lid", { radius: 0.15, height: 0.1, sides: 8, at: [kettle[0], kettle[1] + 0.2, kettle[2]], color: "cloth_3" });
  box(root, "kettle_spout", { size: [0.16, 0.13, 0.13], at: [kettle[0] + 0.18, kettle[1] + 0.06, kettle[2]], color: "cloth_2" });
  box(root, "kettle_knob", { size: [0.13, 0.06, 0.13], at: [kettle[0], kettle[1] + 0.29, kettle[2]], color: "outline_0" });
  merge(root, "crates", root.children.slice());
  colliderBox(root, { at: [0.3, 0, 0.05], size: [1.3, 0.8] });
}

export function build(p: Params) {
  if (p.kind === 1) {
    const root = model("camp_crates");
    crateStack(root);
    return root;
  }
  const root = model("log_seat");
  logSeat(root);
  return root;
}
