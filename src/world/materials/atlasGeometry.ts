import { BufferGeometry, Float32BufferAttribute } from "three";
import type { Swatch } from "../../../art/lib/mw/swatches";
import { atlasCell, type Atlas } from "./atlas";

export type Point3 = readonly [x: number, y: number, z: number];
export type AtlasFace = {
  points: readonly [Point3, Point3, Point3];
  cell: Swatch | `tile_${string}`;
};

export function ringFaces(inner: readonly Point3[], outer: readonly Point3[], sector: number, cell: AtlasFace["cell"]): AtlasFace[] {
  const next = (sector + 1) % inner.length;
  return [
    { points: [inner[sector], outer[sector], outer[next]], cell },
    { points: [inner[sector], outer[next], inner[next]], cell },
  ];
}

type Vector = [number, number, number];

function normalize([x, y, z]: Vector): Vector {
  const length = Math.hypot(x, y, z) || 1;
  return [x / length, y / length, z / length];
}

function cross([ax, ay, az]: Vector, [bx, by, bz]: Vector): Vector {
  return [ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx];
}

function dot(a: readonly number[], b: readonly number[]) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

// Like the model library, project a stable axis onto the face so one cell
// stays one metre on cliffs and slopes. Rows run downhill on steep faces and
// toward +Z on the ground, so tiles keep one orientation across the terrain.
export function tileUvs([a, b, c]: AtlasFace["points"]): [number, number][] {
  const normal = normalize(cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]));
  const horizontal: Vector = Math.abs(normal[0]) > Math.max(Math.abs(normal[1]), Math.abs(normal[2])) ? [0, 0, 1] : [1, 0, 0];
  const along = dot(horizontal, normal);
  const u = normalize([horizontal[0] - normal[0] * along, horizontal[1] - normal[1] * along, horizontal[2] - normal[2] * along]);
  let v = cross(normal, u);
  if ((Math.abs(normal[1]) < 0.7 ? -v[1] : v[2]) < 0) v = [-v[0], -v[1], -v[2]];
  return [a, b, c].map((point): [number, number] => [dot(point, u), dot(point, v)]);
}

export function createAtlasGeometry(atlas: Atlas, faces: readonly AtlasFace[]) {
  const positions: number[] = [];
  const uvs: number[] = [];
  const cells: number[] = [];
  for (const { points, cell } of faces) {
    const coordinates = atlasCell(atlas, cell);
    const faceUvs = tileUvs(points);
    for (const [index, [x, y, z]] of points.entries()) {
      positions.push(x, y, z);
      uvs.push(...faceUvs[index]);
      cells.push(...coordinates);
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  geometry.setAttribute("uv1", new Float32BufferAttribute(cells, 2));
  geometry.computeVertexNormals();
  return geometry;
}
