// art/models/keeper_house.ts: the lighthouse keeper's whitewashed cottage, and (kind 1) a timber rail fence.
// The cottage's long front with the door faces +Z; the fence segment runs along X.
import { box, colliderBox, fx, group, merge, mesh, model, paint, prism, tile, type ModelNode, type Params } from "../lib/mw";

// Built with the ridge along local Z and the front on local +X, then turned so the front faces +Z.
const halfWidth = 1.9;
const halfDepth = 2.6;
const baseTop = 0.4;
const wallTop = 2.6;
const rise = 1.3;
const overhang = 0.35;
const roofDepth = 0.2;

function slope(parent: ModelNode, name: string, left: number, right: number, heightLeft: number, heightRight: number, span: number) {
  const back = -span / 2;
  const front = span / 2;
  return mesh(parent, name, {
    color: "roof_2",
    positions: [
      [left, heightLeft, front], [right, heightRight, front], [right, heightRight - roofDepth, front], [left, heightLeft - roofDepth, front],
      [left, heightLeft, back], [right, heightRight, back], [right, heightRight - roofDepth, back], [left, heightLeft - roofDepth, back],
    ],
    faces: [
      [0, 2, 1], [0, 3, 2], [4, 5, 6], [4, 6, 7], [0, 1, 5], [0, 5, 4],
      [3, 7, 6], [3, 6, 2], [0, 4, 7], [0, 7, 3], [1, 2, 6], [1, 6, 5],
    ],
  });
}

/** A lit window on the wall facing `side` (local +X/−X, or +Z/−Z). */
function window(parent: ModelNode, name: string, side: "x" | "-x" | "z" | "-z", along: number, y = 1.15) {
  const sign = side.startsWith("-") ? -1 : 1;
  const onX = side.endsWith("x");
  const face = onX ? halfWidth : halfDepth;
  const place = (out: number, height: number): [number, number, number] =>
    onX ? [sign * (face + out), height, along] : [along, height, sign * (face + out)];
  const size = (width: number, height: number, depth: number): [number, number, number] =>
    onX ? [depth, height, width] : [width, height, depth];
  box(parent, `${name}_frame`, { at: place(0, y - 0.05), size: size(0.82, 0.98, 0.12), color: "wood_1" });
  box(parent, `${name}_glass`, { at: place(0.03, y + 0.03), size: size(0.6, 0.78, 0.1), color: "emissive_1" });
  box(parent, `${name}_bar`, { at: place(0.05, y + 0.38), size: size(0.62, 0.06, 0.08), color: "wood_1" });
  box(parent, `${name}_sill`, { at: place(0.06, y - 0.1), size: size(0.92, 0.08, 0.2), color: "paper_2" });
}

function cottage() {
  const root = model("keeper_house");
  const house = group(root, "house", { rotY: -90 });

  const base = box(house, "base", { size: [2 * halfWidth + 0.12, baseTop, 2 * halfDepth + 0.12], color: "stone_2" });
  tile(base, "cobbles", ({ normal }) => Math.abs(normal[1]) < 0.5);
  box(house, "walls", { at: [0, baseTop, 0], size: [2 * halfWidth, wallTop - baseTop, 2 * halfDepth], color: "paper_3" });
  prism(house, "gables", { at: [0, wallTop, 0], size: [2 * halfDepth, rise, 2 * halfWidth], rotY: 90, color: "paper_3" });
  for (const [index, x] of [-halfWidth, halfWidth].entries()) {
    box(house, `corner_${index}_front`, { at: [x, baseTop, halfDepth], size: [0.16, wallTop - baseTop, 0.16], color: "paper_2" });
    box(house, `corner_${index}_back`, { at: [x, baseTop, -halfDepth], size: [0.16, wallTop - baseTop, 0.16], color: "paper_2" });
  }

  // Roof: shingled slopes resting on the gables, with a dark ridge cap.
  const pitch = rise / halfWidth;
  const eave = halfWidth + overhang;
  const topAt = (x: number) => wallTop + pitch * (halfWidth - Math.abs(x)) + roofDepth;
  const span = 2 * halfDepth + 0.5;
  for (const [side, left, right] of [["left", -eave, 0], ["right", 0, eave]] as const) {
    const panel = slope(house, `roof_${side}`, left, right, topAt(left), topAt(right), span);
    tile(panel, "shingles", ({ normal }) => normal[1] > 0.5, { rotate: 90 });
    paint(panel, "wood_1", ({ normal }) => normal[1] < -0.5);
  }
  box(house, "ridge_cap", { at: [0, topAt(0) - 0.12, 0], size: [0.3, 0.22, span + 0.06], color: "roof_1" });

  const chimney = box(house, "chimney", { at: [-0.85, topAt(-0.85) - 0.6, -1.55], size: [0.62, 1.55, 0.62], color: "stone_2" });
  tile(chimney, "cobbles", ({ normal }) => Math.abs(normal[1]) < 0.5);
  const crown = box(house, "chimney_crown", { at: [-0.85, topAt(-0.85) + 0.95, -1.55], size: [0.76, 0.14, 0.76], color: "stone_3" });
  paint(crown, "stone_0", ({ normal }) => normal[1] > 0.5);

  // Front door with a step and a lamp, windows all round.
  const door = box(house, "door", { at: [halfWidth + 0.03, baseTop, 0.75], size: [0.12, 1.78, 0.88], color: "wood_1" });
  tile(door, "planks", ({ normal }) => Math.abs(normal[0]) > 0.5);
  box(house, "door_frame", { at: [halfWidth + 0.01, baseTop - 0.02, 0.75], size: [0.12, 1.92, 1.08], color: "wood_2" });
  box(house, "door_step", { at: [halfWidth + 0.28, 0, 0.75], size: [0.5, 0.24, 1.2], color: "stone_3" });
  box(house, "door_lamp", { at: [halfWidth + 0.1, 2.05, 1.42], size: [0.12, 0.22, 0.16], color: "emissive_1" });
  window(house, "window_front", "x", -1.1);
  window(house, "window_back_0", "-x", -1.1);
  window(house, "window_back_1", "-x", 1.1);
  window(house, "window_end_0", "z", 0);
  window(house, "window_end_1", "-z", 0);

  merge(house, "cottage", house.children.slice());
  fx(house, "chimney", { at: [-0.85, topAt(-0.85) + 1.12, -1.55] });
  colliderBox(root, { at: [0, 0, 0], size: [2 * halfDepth + 0.15, 2 * halfWidth + 0.15] });
  return root;
}

/** A three-post fence segment, 3 m long. */
function railFence() {
  const root = model("rail_fence");
  for (const [index, x] of [-1.45, 0, 1.45].entries()) {
    const post = box(root, `post_${index}`, { at: [x, 0, 0], size: [0.16, 1.02, 0.16], color: "wood_1" });
    paint(post, "wood_3", ({ normal }) => normal[1] > 0.5);
  }
  for (const [index, y] of [0.42, 0.8].entries()) {
    box(root, `rail_${index}`, { at: [0, y, 0.1], size: [3.12, 0.1, 0.06], color: "wood_2" });
  }
  merge(root, "fence", root.children.slice());
  colliderBox(root, { at: [0, 0, 0], size: [3.1, 0.3] });
  return root;
}

export function build(params: Params) {
  return params.kind === 1 ? railFence() : cottage();
}
