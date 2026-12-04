import { box, colliderBox, merge, model, paint, spawn, tile } from "../lib/mw";

export function build() {
  const root = model("chair");
  for (const [side, x] of [-0.32, 0.32].entries()) {
    for (const [end, z] of [-0.31, 0.31].entries()) {
      box(root, `leg_${side}_${end}`, { at: [x, 0, z], size: [0.145, 0.59, 0.15], color: "wood_1" });
    }
    const post = box(root, `back_post_${side}`, {
      at: [x, 0.52, -0.32], size: [0.145, 0.86, 0.17], color: "wood_2",
    });
    for (const { vertices } of post.faces) {
      for (const vertex of vertices) vertex.z -= vertex.y * 0.16;
    }
  }
  box(root, "seat_frame", { at: [0, 0.5, 0], size: [0.84, 0.16, 0.84], color: "wood_2" });
  paint(box(root, "seat_pad", { at: [0, 0.647, 0.018], size: [0.77, 0.13, 0.76], color: "roof_2" }),
    "roof_3", ({ normal }) => normal[1] > 0.5);
  const back = box(root, "back_panel", { at: [0, 0.91, -0.39], size: [0.8, 0.51, 0.17], color: "wood_3" });
  for (const { vertices } of back.faces) {
    for (const vertex of vertices) vertex.z -= vertex.y * 0.16;
  }
  tile(back, "planks", ({ normal }) => Math.abs(normal[2]) > 0.5);
  box(root, "lower_stretcher", { at: [0, 0.22, -0.31], size: [0.64, 0.14, 0.15], color: "wood_2" });
  merge(root, "chair_joinery", root.children);
  colliderBox(root, { at: [0, 0, -0.06], size: [0.84, 0.97] });
  // The sitter's feet rest on the floor anchor; the sit pose lifts the hips onto the 0.78 m seat.
  spawn(root, "seat", { at: [0, 0, -0.04], facingDeg: 0 });
  // Beside the seat and slightly back, clear of the chair and a desk in front of it.
  spawn(root, "seat_stand", { at: [-0.8, 0, -0.3], facingDeg: 0 });
  return root;
}
