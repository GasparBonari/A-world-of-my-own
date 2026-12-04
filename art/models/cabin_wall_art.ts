import { box, extrude, group, interact, merge, model, type Params } from "../lib/mw";

function worldMap() {
  const root = model("world_map");
  box(root, "wooden_frame", { size: [1.8, 1.13, 0.15], color: "wood_3" });
  box(root, "paper_edge", { at: [0, 0.086, 0.078], size: [1.63, 0.956, 0.035], color: "paper_2" });
  box(root, "oceans", { at: [0, 0.14, 0.102], size: [1.52, 0.847, 0.025], color: "water_2" });
  const land = [
    { name: "north_america", color: "sand_2", coast: [[-0.7, 0.842], [-0.49, 0.929], [-0.27, 0.91], [-0.3, 0.78], [-0.43, 0.739], [-0.47, 0.647], [-0.36, 0.562], [-0.45, 0.515], [-0.57, 0.638], [-0.6, 0.769], [-0.7, 0.78]] },
    { name: "south_america", color: "mustard_2", coast: [[-0.4, 0.534], [-0.27, 0.553], [-0.14, 0.48], [-0.18, 0.375], [-0.29, 0.204], [-0.34, 0.241], [-0.33, 0.353], [-0.43, 0.452]] },
    { name: "greenland", color: "paper_3", coast: [[-0.243, 0.896], [-0.113, 0.93], [-0.106, 0.836], [-0.175, 0.794]] },
    { name: "eurasia", color: "sand_2", coast: [[-0.083, 0.763], [0.08, 0.86], [0.26, 0.913], [0.62, 0.865], [0.708, 0.785], [0.575, 0.735], [0.491, 0.601], [0.393, 0.593], [0.358, 0.504], [0.263, 0.587], [0.216, 0.688], [0.105, 0.658], [-0.034, 0.694]] },
    { name: "africa", color: "mustard_3", coast: [[-0.016, 0.624], [0.126, 0.646], [0.237, 0.531], [0.143, 0.361], [0.061, 0.31], [0.025, 0.48], [-0.055, 0.51]] },
    { name: "australia", color: "sand_2", coast: [[0.452, 0.357], [0.577, 0.438], [0.691, 0.395], [0.674, 0.294], [0.565, 0.261], [0.45, 0.288]] },
  ] as const;
  for (const { name, color, coast } of land) {
    const silhouette = extrude(root, name, { at: [0, 0, 0.114], polygon: coast, height: 0.019, color });
    // Stand the closed silhouettes on the map face.
    for (const { vertices } of silhouette.faces) {
      for (const vertex of vertices) vertex.set(vertex.x, vertex.z, -vertex.y + 0.019);
    }
  }
  for (const [index, [x, y]] of [[-0.47, 0.713], [0.068, 0.752], [0.528, 0.668]].entries()) {
    box(root, `pin_${index}`, { at: [x, y, 0.135], size: [0.081, 0.076, 0.041], color: "roof_3" });
  }
  merge(root, "pinned_world_map", root.children);
  interact(root, "world_map", { at: [0.28, 0.14, 0.52], radius: 1.2 });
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
  return p.photos ? photoFrames() : worldMap();
}
