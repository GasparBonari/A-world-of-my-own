// art/models/ski_lift_station.ts: a ski lift terminal. Params: gauge (bullwheel diameter), cable (bullwheel height),
// top (1 for the summit terminal). The cables leave toward −Z; the bullwheel axis is the origin. The base terminal
// has a log operator's hut and the lift's reserved `ix_ski_lift` anchor; the top terminal has a stone drive house.
import { box, colliderBox, colliderCircle, cylinder, interact, model, paint, prism, tile, type ModelNode, type Params } from "../lib/mw";

const halfWidth = 2.7;
const front = 2.3;
const back = -3.1;
const postTop = 4.3;

function hut(parent: ModelNode, top: boolean) {
  const x = halfWidth + 1.75;
  const z = -0.6;
  const walls = box(parent, "hut_walls", { at: [x, 0, z], size: [2.3, 2.3, 2.8], color: top ? "stone_2" : "log_2" });
  if (top) tile(walls, "cobbles", ({ normal }) => Math.abs(normal[1]) < 0.5);
  else tile(walls, "logs", ({ normal }) => Math.abs(normal[1]) < 0.5);
  const roof = prism(parent, "hut_roof", { at: [x, 2.3, z], size: [2.8, 0.9, 3.3], rotY: 90, color: "roof_2" });
  tile(roof, "shingles", ({ normal }) => normal[1] > 0.3, { rotate: 90 });
  paint(roof, "wood_1", ({ normal }) => normal[1] < -0.5);
  paint(roof, top ? "stone_3" : "log_3", ({ normal }) => Math.abs(normal[2]) > 0.9);
  // A lit window toward the line and the door toward the trail (+Z).
  box(parent, "hut_window_frame", { at: [x - 1.2, 1.0, z - 0.3], size: [0.12, 0.9, 1.0], color: "wood_1" });
  box(parent, "hut_window", { at: [x - 1.23, 1.08, z - 0.3], size: [0.1, 0.74, 0.8], color: "emissive_1" });
  const door = box(parent, "hut_door", { at: [x + 0.25, 0, z + 1.42], size: [0.9, 1.85, 0.1], color: "wood_1" });
  tile(door, "planks", ({ normal }) => Math.abs(normal[2]) > 0.5);
  box(parent, "hut_back_window", { at: [x + 1.17, 1.05, z], size: [0.1, 0.7, 0.8], color: top ? "emissive_1" : "wood_1" });
  colliderBox(parent, { at: [x, 0, z], size: [2.3, 2.8] });
}

export function build(p: Params) {
  const gauge = p.gauge ?? 3.2;
  const cable = p.cable ?? 3.4;
  const top = p.top === 1;
  // The base rope rises toward the first pylon. End its canopy before the uphill departure.
  const roofBack = top ? back : -1.05;
  const root = model(top ? "ski_lift_station_top" : "ski_lift_station");

  const deck = box(root, "deck", { at: [0, 0, (front + back) / 2], size: [2 * halfWidth + 0.3, 0.13, front - back + 0.3], color: "wood_2" });
  tile(deck, "planks", ({ normal }) => normal[1] > 0.5, { rotate: 90 });
  // Yellow lines mark where riders board (base) or step off (top) beside the bullwheel.
  const side = top ? -1 : 1;
  box(root, "boarding_line", { at: [side * gauge / 2, 0.14, -1.3], size: [1.5, 0.02, 0.2], color: "mustard_2" });

  // Timber posts and a shingled gable roof over the bullwheel, high enough for the chairs to swing under.
  for (const [index, [x, z]] of [[-halfWidth, front - 0.2], [halfWidth, front - 0.2], [-halfWidth, roofBack + 0.2], [halfWidth, roofBack + 0.2]].entries()) {
    cylinder(root, `post_${index}`, { at: [x, 0.15, z], radius: 0.16, height: postTop - 0.15, sides: 6, color: "log_2" });
    colliderCircle(root, { at: [x, 0, z], radius: 0.25 });
  }
  for (const [index, z] of [front - 0.2, roofBack + 0.2].entries()) {
    box(root, `tie_beam_${index}`, { at: [0, postTop - 0.25, z], size: [2 * halfWidth + 0.3, 0.25, 0.28], color: "log_1" });
  }
  const roof = prism(root, "roof", { at: [0, postTop, (front + roofBack) / 2], size: [front - roofBack + 0.7, 1.15, 2 * halfWidth + 0.9], rotY: 90, color: "roof_2" });
  tile(roof, "shingles", ({ normal }) => normal[1] > 0.3, { rotate: 90 });
  paint(roof, "wood_1", ({ normal }) => normal[1] < -0.5);
  paint(roof, "log_3", ({ normal }) => Math.abs(normal[2]) > 0.9);

  // The bullwheel on its drive column, with the drive housing above it.
  cylinder(root, "column", { at: [0, 0.15, 0], radius: 0.24, height: cable - 0.2, sides: 8, color: "metal_1" });
  const wheel = cylinder(root, "bullwheel", { at: [0, cable - 0.12, 0], radius: gauge / 2 - 0.09, height: 0.16, sides: 16, color: "metal_2" });
  paint(wheel, "metal_3", ({ normal }) => normal[1] > 0.5);
  cylinder(root, "hub", { at: [0, cable - 0.3, 0], radius: 0.32, height: 0.5, sides: 8, color: "metal_0" });
  box(root, "drive_housing", { at: [0, cable + 0.2, 0], size: [0.9, 0.55, 1.1], color: top ? "metal_1" : "roof_1" });
  colliderCircle(root, { at: [0, 0, 0], radius: 0.4 });

  hut(root, top);
  if (!top) interact(root, "ski_lift", { at: [gauge / 2, 1, -1.3], radius: 1.6 });
  return root;
}
