import { createAtlasGeometry, ringFaces, type AtlasFace, type Point3 } from "../materials/atlasGeometry";
import type { Atlas } from "../materials/atlas";

export function createOceanV1(atlas: Atlas, shore: readonly Point3[]) {
  // All rings share a plane. Their widths follow the coastline, with an
  // intermittent foam band separating the shallows from land.
  const scales = [0.999, 1.024, 1.047, 1.132, 1.285, 2.05, 12];
  const rings = scales.map((scale, band) => shore.map(([x, , z], index): Point3 => {
    const variation = band > 0 && band < 5 ? ((index * 7 % 11) - 5) * 0.0017 : 0;
    return [x * (scale + variation), 0.006, z * (scale + variation)];
  }));
  const colors: readonly AtlasFace["cell"][] = ["water_3", "foam_1", "water_3", "tile_water_shallow", "water_1", "water_0"];
  const faces = colors.flatMap((color, band) => shore.flatMap((_, index) =>
    ringFaces(rings[band], rings[band + 1], index, band === 1 && index % 5 === 3 ? "water_3" : color),
  ));

  for (const [index, [x, , z]] of shore.entries()) {
    const [nextX, , nextZ] = shore[(index + 1) % shore.length];
    for (let ripple = 0; ripple < 3; ripple++) {
      if ((index * 7 + ripple * 5) % 11 < 4) continue;
      const offset = (index * 13 + ripple * 17) % 19;
      const reach = 1.075 + ripple * 0.235 + offset * 0.008;
      const start = 0.08 + offset * 0.023;
      const end = start + 0.28 + (index % 5) * 0.07;
      const point = (fraction: number, radius: number): Point3 => [
        (x + (nextX - x) * fraction) * radius,
        0.021,
        (z + (nextZ - z) * fraction) * radius,
      ];
      const width = 0.006 + (index % 4) * 0.004;
      const near = [point(start, reach), point(end, reach + 0.006)];
      const far = [point(start + 0.065, reach + width), point(end + 0.055, reach + width + 0.006)];
      const cell = ripple === 0 ? "foam_0" : ripple === 1 ? "water_3" : "water_2";
      faces.push(...ringFaces(near, far, 0, cell));
    }
  }

  return createAtlasGeometry(atlas, faces);
}
