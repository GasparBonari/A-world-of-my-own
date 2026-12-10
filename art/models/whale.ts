import { cylinder, extrude, merge, mesh, model, paint, smooth, sphere, type Params } from "../lib/mw";

/**
 * A stylised humpback, nose toward +Z. Poses follow one surfacing: 0 rests below the water, 1 rises, 2 spouts and
 * 3 dives with the flukes raised. The runtime lifts and pitches the body along the arc.
 */
export function build({ pose = 0 }: Params) {
  const root = model("whale");
  const dive = pose === 3;
  // [z, centre height, half-width, half-height]; the tail stock lifts as the flukes rise on the dive.
  const rings = [
    [-3.7, dive ? 1.25 : 0.72, 0.22, 0.2],
    [-2.9, dive ? 1.0 : 0.78, 0.5, 0.42],
    [-1.6, 0.86, 0.92, 0.7],
    [-0.1, 0.9, 1.08, 0.8],
    [1.4, 0.88, 1.02, 0.76],
    [2.6, 0.8, 0.8, 0.6],
    [3.3, 0.7, 0.5, 0.4],
    [3.7, 0.64, 0.22, 0.18],
  ];
  const sides = 8;
  const positions = rings.flatMap(([z, y, rx, ry]) => Array.from({ length: sides }, (_, i) => {
    const angle = i * 2 * Math.PI / sides;
    return [rx * Math.cos(angle), y + ry * Math.sin(angle), z] as const;
  }));
  const faces: [number, number, number][] = [];
  for (let ring = 0; ring < rings.length - 1; ring++) {
    for (let i = 0; i < sides; i++) {
      const a = ring * sides + i;
      const b = ring * sides + (i + 1) % sides;
      faces.push([a, b, a + sides], [b, b + sides, a + sides]);
    }
  }
  const nose = (rings.length - 1) * sides;
  for (let i = 1; i < sides - 1; i++) faces.push([0, i + 1, i], [nose, nose + i, nose + i + 1]);
  const body = smooth(mesh(root, "body", { positions, faces, color: "metal_1" }));
  paint(body, "cloth_1", ({ normal }) => normal[1] > 0.3);
  paint(body, "metal_3", ({ normal }) => normal[1] < -0.55);

  extrude(root, "dorsal", { polygon: [[0, 0.3], [0.14, 0], [0, -0.45], [-0.14, 0]], height: 0.3, at: [0, 1.5, -1.7],
    color: "cloth_1" });
  for (const side of [-1, 1]) {
    extrude(root, `flipper_${side < 0 ? "left" : "right"}`, {
      polygon: [[0, 0.35], [side * 1.5, -0.4], [side * 1.6, -0.75], [0, -0.3]],
      height: 0.14, at: [side * 0.9, 0.55, 1.6], color: "metal_3",
    });
  }
  const flukes = extrude(root, "flukes", {
    polygon: [[-0.2, 0.25], [-0.85, 0], [-1.3, -0.45], [-0.75, -0.5], [0, -0.25], [0.75, -0.5], [1.3, -0.45],
      [0.85, 0], [0.2, 0.25]],
    height: 0.15, at: [0, dive ? 1.35 : 0.65, -3.75], color: "cloth_1",
  });
  // On the dive the flukes tip up past the vertical behind the sinking body.
  if (dive) flukes.rotation.set(Math.sin(0.7), 0, 0, Math.cos(0.7));

  if (pose === 2) {
    // The blow: a narrow jet opening into a cloud over the blowhole.
    cylinder(root, "jet", { radius: 0.18, radiusTop: 0.5, height: 1.3, sides: 6, at: [0, 1.55, 2.2], color: "foam_2" });
    cylinder(root, "plume", { radius: 0.5, radiusTop: 0.95, height: 1.1, sides: 6, at: [0, 2.85, 2.2], color: "foam_3" });
    sphere(root, "puff", { radius: 0.95, squash: 0.7, at: [0, 3.6, 2.2], color: "foam_3" });
  }
  const whale = merge(root, "whale_mesh", root.children);
  whale.at = [0, -Math.min(...whale.faces.flatMap(({ vertices }) => vertices.map(({ y }) => y))), 0];
  return root;
}
