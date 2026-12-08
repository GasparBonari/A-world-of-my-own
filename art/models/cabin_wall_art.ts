import { box, extrude, group, interact, merge, model, type Params } from "../lib/mw";

// An empty frame where the wall map hung: the same moulding and mount, with nothing pinned to it.
function wallFrame() {
  const root = model("wall_frame");
  const [width, height] = [1.5, 0.674];
  box(root, "wooden_frame", { size: [width + 0.3, height + 0.24, 0.15], color: "wood_3" });
  box(root, "paper_edge", { at: [0, 0.06, 0.078], size: [width + 0.16, height + 0.12, 0.035], color: "paper_2" });
  box(root, "blank_mount", { at: [0, 0.12, 0.102], size: [width + 0.06, height, 0.025], color: "paper_3" });
  merge(root, "empty_wall_frame", root.children);
  return root;
}

function photoFrames() {
  const root = model("photo_frames");
  for (const [index, x] of [-0.29, 0.29].entries()) {
    const frame = group(root, `frame_${index}`, { at: [x, index * 0.11, 0], rotY: index ? -6 : 8 });
    const rim = box(frame, `rim_${index}`, { size: [0.5, 0.56, 0.125], color: index ? "wood_3" : "wood_1" });
    const mount = box(frame, `mount_${index}`, { at: [0, 0.053, 0.066], size: [0.412, 0.45, 0.035], color: "paper_3" });
    const picture = box(frame, `sky_${index}`, { at: [0, 0.15, 0.088], size: [0.324, 0.288, 0.025], color: index ? "sky_2" : "cloth_2" });
    const landscape = extrude(frame, `landscape_${index}`, {
      at: [0, 0, 0.1],
      polygon: index ? [[-0.162, 0.15], [-0.162, 0.255], [-0.049, 0.271], [0.022, 0.333], [0.162, 0.269], [0.162, 0.15]]
        : [[-0.162, 0.15], [-0.162, 0.225], [-0.027, 0.393], [0.066, 0.258], [0.106, 0.3], [0.162, 0.239], [0.162, 0.15]],
      height: 0.018, color: index ? "water_2" : "snow_2",
    });
    for (const { vertices } of landscape.faces) {
      for (const vertex of vertices) vertex.set(vertex.x, vertex.z, -vertex.y + 0.018);
    }
    merge(frame, `landscape_photo_${index}`, [rim, mount, picture, landscape]);
  }
  interact(root, "photo_frames", { at: [0, 0.27, 0.48], radius: 1.2 });
  return root;
}

export function build(p: Params) {
  return p.photos ? photoFrames() : wallFrame();
}
