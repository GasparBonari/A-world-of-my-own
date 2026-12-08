import { box, extrude, merge, mesh, model, paint, smooth, type Params } from "../lib/mw";

export function build({ pose = 0 }: Params) {
  const root = model("dolphin");
  const tail = 0.13 * pose;
  const rings = [
    [-1.6, 0.39 + tail, 0.12, 0.1],
    [-1.14, 0.51 + tail / 2, 0.20, 0.16],
    [-0.50, 0.59, 0.37, 0.29],
    [0.24, 0.63, 0.43, 0.37],
    [0.80, 0.62, 0.37, 0.30],
    [1.03, 0.54, 0.28, 0.22],
    [1.24, 0.43, 0.19, 0.10],
    [1.52, 0.43, 0.13, 0.075],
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
  const body = smooth(mesh(root, "body", { positions, faces, color: "metal_2" }));
  paint(body, "cloth_2", ({ normal }) => normal[1] > 0.23);
  paint(body, "paper_2", ({ normal }) => normal[1] < -0.58);

  const dorsal = extrude(root, "dorsal", {
    polygon: [[0, 0.42], [0.26, 0.18], [0.69, -0.40], [0.58, -0.49], [0.28, -0.43], [0, -0.54]],
    height: 0.13, at: [0.065, 0.82, 0], color: "cloth_2",
  });
  dorsal.rotation.set(0, 0, Math.SQRT1_2, Math.SQRT1_2);
  for (const side of [-1, 1]) {
    const pectoral = extrude(root, "pectoral", {
      polygon: [[0, 0.15], [side * 0.28, 0.04], [side * 0.62, -0.41], [side * 0.48, -0.54], [0, -0.32]],
      height: 0.13, at: [side * 0.27, 0.29, 0.32], color: "metal_2",
    });
    pectoral.rotation.set(0, 0, -side * Math.sin(0.20), Math.cos(0.20));
    box(root, "eye", { size: [0.13, 0.125, 0.15], at: [side * 0.32, 0.59, 0.84], color: "metal_0" });
  }
  extrude(root, "flukes", {
    polygon: [[-0.18, 0.19], [-0.56, 0], [-0.80, -0.28], [-0.52, -0.32], [0, -0.18],
      [0.52, -0.32], [0.80, -0.28], [0.56, 0], [0.18, 0.19]],
    height: 0.13, at: [0, 0.32 + tail, -1.60], color: "cloth_2",
  });
  const dolphin = merge(root, "dolphin_mesh", root.children);
  dolphin.at = [0, -Math.min(...dolphin.faces.flatMap(({ vertices }) => vertices.map(({ y }) => y))), 0];
  return root;
}
