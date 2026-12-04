import { box, interact, merge, model, paint, type Params } from "../lib/mw";

function notebook() {
  const root = model("notebook");
  box(root, "cloth_cover", { size: [0.77, 0.067, 0.55], color: "roof_2" });
  for (const [side, x] of [-0.18, 0.18].entries()) {
    const page = box(root, `page_${side}`, { at: [x, 0.05, 0], size: [0.352, 0.091, 0.51], color: "paper_3" });
    for (const { vertices } of page.faces) {
      for (const vertex of vertices) vertex.y += Math.abs(vertex.x + x) * 0.14;
    }
    for (const [index, z] of [-0.145, -0.05, 0.045, 0.14].entries()) {
      const line = box(root, `notes_${side}_${index}`, {
        at: [x - 0.018, 0.145, z], size: [index === 3 ? 0.174 : 0.25, 0.015, 0.042], color: "paper_1",
      });
      for (const { vertices } of line.faces) {
        for (const vertex of vertices) vertex.y += Math.abs(vertex.x + x - 0.018) * 0.14;
      }
    }
  }
  box(root, "ribbon", { at: [0.063, 0.063, 0.256], size: [0.094, 0.06, 0.19], color: "roof_3" });
  merge(root, "bound_notebook", root.children);
  interact(root, "notebook", { at: [0, 0.22, 0.33], radius: 1.2 });
  return root;
}

function documents() {
  const root = model("documents");
  box(root, "inbox", { size: [0.58, 0.076, 0.67], color: "wood_1" });
  for (const [side, x] of [-0.255, 0.255].entries()) {
    box(root, `inbox_side_${side}`, { at: [x, 0.065, -0.028], size: [0.085, 0.16, 0.555], color: "wood_2" });
  }
  box(root, "inbox_back", { at: [0, 0.06, -0.303], size: [0.58, 0.17, 0.08], color: "wood_2" });
  box(root, "folder", { at: [-0.012, 0.073, 0.01], size: [0.436, 0.065, 0.56], color: "mustard_2" });
  box(root, "paper_stack", { at: [0.014, 0.126, 0.038], rotY: 7, size: [0.364, 0.083, 0.44], color: "paper_3" });
  box(root, "paper_heading", { at: [0.009, 0.208, -0.085], rotY: 7, size: [0.249, 0.019, 0.058], color: "cloth_2" });
  box(root, "paper_paragraph", { at: [0.015, 0.208, 0.035], rotY: 7, size: [0.228, 0.015, 0.069], color: "paper_1" });
  merge(root, "inbox_and_papers", root.children);
  interact(root, "documents", { at: [0, 0.25, 0.45], radius: 1.2 });
  return root;
}

function phone() {
  const root = model("phone");
  paint(box(root, "phone_case", { size: [0.31, 0.107, 0.56], color: "metal_0" }),
    "metal_2", ({ normal }) => normal[1] > 0.5);
  box(root, "phone_display", { at: [0, 0.104, 0], size: [0.245, 0.035, 0.453], color: "water_1" });
  box(root, "phone_notification", { at: [0, 0.136, -0.038], size: [0.19, 0.02, 0.139], color: "water_3" });
  merge(root, "handset", root.children);
  interact(root, "phone", { at: [0, 0.22, 0.4], radius: 1.2 });
  return root;
}

export function build(p: Params) {
  if (p.kind === 1) return documents();
  if (p.kind === 2) return phone();
  return notebook();
}
