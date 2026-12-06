// art/models/tent.ts: A-frame ridge tent with an open door, ground sheet and a lantern. Ridge along Z, door at +Z.
import { box, colliderBox, cone, merge, mesh, model, strut, type ModelNode } from "../lib/mw";

const halfWidth = 1.1;
const halfLength = 1.25;
const height = 1.5;
const floor = 0.04;

function gable(parent: ModelNode, name: string, z: number, scale: number, color: "mustard_0" | "mustard_1") {
  const side = Math.sign(z);
  const w = halfWidth * scale;
  // Wound so the face points out of the gable.
  const faces = side > 0 ? [[0, 1, 2]] as const : [[0, 2, 1]] as const;
  return mesh(parent, name, {
    positions: [[-w, floor, z], [w, floor, z], [0, floor + height * scale, z]], faces, color,
  });
}

export function build() {
  const root = model("tent");
  box(root, "ground_sheet", { size: [2 * halfWidth + 0.3, floor, 2 * halfLength + 0.5], at: [0, 0, 0.12], color: "cloth_1" });

  const w = halfWidth;
  const l = halfLength;
  const top = floor + height;
  mesh(root, "fly", {
    color: "mustard_2",
    positions: [[-w, floor, l], [w, floor, l], [0, top, l], [-w, floor, -l], [w, floor, -l], [0, top, -l]],
    faces: [
      [0, 1, 2], [3, 5, 4],
      [1, 4, 5], [1, 5, 2],
      [0, 2, 5], [0, 5, 3],
      [0, 3, 4], [0, 4, 1],
    ],
  });
  // A darker hem along both sides, standing just proud of the fly.
  const slope = Math.atan2(height, w);
  const out = 0.012;
  for (const side of [-1, 1]) {
    const hem = 0.32;
    const x0 = side * (w + out * Math.sin(slope));
    const x1 = side * (w - hem * Math.cos(slope) + out * Math.sin(slope));
    const y0 = floor + out * Math.cos(slope);
    const y1 = y0 + hem * Math.sin(slope);
    const faces = side > 0
      ? [[0, 1, 2], [1, 3, 2]] as const
      : [[0, 2, 1], [1, 2, 3]] as const;
    mesh(root, `hem_${side > 0 ? "r" : "l"}`, {
      color: "roof_2", faces,
      positions: [[x0, y0, l + 0.01], [x0, y0, -l - 0.01], [x1, y1, l + 0.01], [x1, y1, -l - 0.01]],
    });
  }
  box(root, "ridge", { size: [0.16, 0.12, 2 * l + 0.12], at: [0, top - 0.07, 0], color: "mustard_3" });

  // Front: a dark doorway with the flap tied back; back: a small vent.
  gable(root, "doorway", l + 0.012, 0.62, "mustard_0");
  strut(root, "door_flap", {
    from: [0.12, floor + 0.05, l + 0.06], to: [0.62, floor + 0.85, l + 0.06], radius: 0.09, sides: 6, color: "mustard_3",
  });
  gable(root, "vent", -l - 0.012, 0.3, "mustard_1");
  for (const [index, z] of [l + 0.08, -l - 0.08].entries()) {
    strut(root, `pole_${index}`, { from: [0, 0, z], to: [0, top + 0.22, z], radius: 0.07, sides: 6, color: "wood_1" });
  }
  merge(root, "tent_body", root.children.slice());

  // A lantern by the door: the glass is a real light, so it is emissive.
  const [lx, lz] = [0.95, l + 0.55];
  box(root, "lantern_base", { size: [0.22, 0.06, 0.22], at: [lx, 0, lz], color: "metal_1" });
  box(root, "lantern_glass", { size: [0.16, 0.2, 0.16], at: [lx, 0.06, lz], color: "emissive_2" });
  cone(root, "lantern_cap", { radius: 0.15, height: 0.12, sides: 6, at: [lx, 0.26, lz], color: "metal_1" });
  box(root, "lantern_handle", { size: [0.13, 0.08, 0.04], at: [lx, 0.37, lz], color: "metal_2" });
  merge(root, "lantern", root.children.filter(({ name }) => name.startsWith("lantern_")));

  colliderBox(root, { at: [0, 0, 0], size: [2 * w + 0.1, 2 * l + 0.2] });
  return root;
}
