import { box, extrude, merge, model, tile } from "../lib/mw";

export function build() {
  const root = model("rug");
  box(root, "bound_edge", { size: [3.85, 0.033, 2.93], color: "paper_2" });
  const weave = box(root, "border_weave", { at: [0, 0.025, 0], size: [3.69, 0.026, 2.77], color: "paper_2" });
  tile(weave, "cabin_rug", ({ normal }) => normal[1] > 0.5);
  box(root, "central_panel", { at: [0, 0.043, 0], size: [2.91, 0.022, 1.93], color: "cloth_1" });
  extrude(root, "large_medallion", {
    at: [0, 0.058, 0], height: 0.022, color: "roof_2",
    polygon: [[-1.13, 0], [0, -0.73], [1.13, 0], [0, 0.73]],
  });
  extrude(root, "small_medallion", {
    at: [0, 0.073, 0], height: 0.025, color: "water_2",
    polygon: [[-0.77, 0], [0, -0.49], [0.77, 0], [0, 0.49]],
  });
  merge(root, "woven_rug", root.children);
  return root;
}
