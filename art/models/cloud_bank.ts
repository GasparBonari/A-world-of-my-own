import { merge, model, paint, sphere } from "../lib/mw";

export function build() {
  const root = model("cloud_bank");
  const lobes = [
    { x: -1.72, y: 0.19, z: 0, radius: 1.34, squash: 0.39 },
    { x: -0.54, y: 0.16, z: -0.1, radius: 1.35, squash: 0.52 },
    { x: 0.76, y: 0, z: 0.11, radius: 1.19, squash: 0.44 },
    { x: 1.73, y: 0.28, z: -0.14, radius: 1.01, squash: 0.36 },
    { x: -1.26, y: 0.62, z: 0.29, radius: 0.94, squash: 0.91 },
    { x: -0.43, y: 1.23, z: -0.22, radius: 0.91, squash: 0.88 },
    { x: 0.46, y: 0.61, z: 0.32, radius: 0.92, squash: 0.83 },
    { x: 1.41, y: 0.49, z: -0.25, radius: 0.65, squash: 0.8 },
    { x: 2.52, y: 0.38, z: 0.14, radius: 0.61, squash: 0.26 },
  ];
  for (const [index, { x, y, z, radius, squash }] of lobes.entries()) {
    const cloud = sphere(root, `lobe_${index}`, {
      at: [x, y, z], radius, squash, rotY: index * 23, color: "cloud_2",
    });
    paint(cloud, "cloud_1", ({ normal }) => normal[1] < -0.1);
    paint(cloud, "cloud_0", ({ normal }) => normal[1] < -0.83);
    paint(cloud, "cloud_3", ({ normal }) => normal[1] - normal[0] * 0.23 > 0.47);
  }
  merge(root, "bank", root.children);
  return root;
}
