import {
  BoxGeometry, ConeGeometry, CylinderGeometry, ExtrudeGeometry, OctahedronGeometry, Quaternion, Shape,
  Triangle as ThreeTriangle, Vector3, type BufferGeometry,
} from "three";
import { group, localMatrix, uniqueName, type ModelNode, type Transform, type Triangle, type Vec2, type Vec3 } from "./nodes";
import type { Swatch } from "./swatches";

type Painted = Transform & { color: Swatch };
type Sized = Painted & { size: Vec3 };
type Round = Painted & { radius: number; height: number; sides: number };
type FaceFilter = (face: { normal: Vec3 }) => boolean;

export function faceNormal([a, b, c]: Triangle): Vector3 {
  const normal = ThreeTriangle.getNormal(a, b, c, new Vector3());
  if (!normal.lengthSq() || !normal.toArray().every(Number.isFinite)) {
    throw new Error("Expected a finite triangle with non-zero area");
  }
  return normal;
}

function fromGeometry(parent: ModelNode, name: string, geometry: BufferGeometry, options: Painted) {
  try {
    const positions = geometry.getAttribute("position");
    const indices = geometry.getIndex();
    const vertices = Array.from({ length: positions.count }, (_, i) =>
      new Vector3().fromBufferAttribute(positions, i).toArray(),
    );
    const faces: Vec3[] = [];
    for (let i = 0; i < (indices?.count ?? positions.count); i += 3) {
      faces.push(indices ? [indices.getX(i), indices.getX(i + 1), indices.getX(i + 2)] : [i, i + 1, i + 2]);
    }
    return mesh(parent, name, { ...options, positions: vertices, faces });
  } finally {
    geometry.dispose();
  }
}

export function box(parent: ModelNode, name: string, options: Sized) {
  const [width, height, depth] = options.size;
  return fromGeometry(parent, name, new BoxGeometry(width, height, depth).translate(0, Math.fround(height / 2), 0), options);
}

// `radiusTop` tapers it into a frustum, e.g. a lighthouse tower.
export function cylinder(parent: ModelNode, name: string, options: Round & { radiusTop?: number }) {
  const { radius, radiusTop = radius, height, sides } = options;
  return fromGeometry(parent, name, new CylinderGeometry(radiusTop, radius, height, sides).translate(0, Math.fround(height / 2), 0), options);
}

export function cone(parent: ModelNode, name: string, options: Round) {
  const { radius, height, sides } = options;
  return fromGeometry(parent, name, new ConeGeometry(radius, height, sides).translate(0, Math.fround(height / 2), 0), options);
}

// A round bar between two points: logs, poles and leaning sticks. `roll` turns
// the facets around the bar's axis, e.g. to rest a flat face on the ground.
export function strut(
  parent: ModelNode, name: string,
  options: Painted & { from: Vec3; to: Vec3; radius: number; sides: number; roll?: number },
) {
  const { from, to, radius, sides, roll = 0, ...painted } = options;
  const start = new Vector3(...from);
  const axis = new Vector3(...to).sub(start);
  const length = axis.length();
  if (!length) throw new Error(`${name}: strut ends must differ`);
  const geometry = new CylinderGeometry(radius, radius, length, sides)
    .rotateY(roll * Math.PI / 180)
    .translate(0, Math.fround(length / 2), 0)
    .applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), axis.normalize()))
    .translate(start.x, start.y, start.z);
  return fromGeometry(parent, name, geometry, painted);
}

// A 32-triangle ball (octahedron subdivided once) for leaf clumps, bushes and
// pebbles. `squash` scales the height. Mark it with smooth() so it reads round.
export function sphere(parent: ModelNode, name: string, options: Painted & { radius: number; squash?: number }) {
  const { radius, squash = 1 } = options;
  const geometry = new OctahedronGeometry(radius, 1).scale(1, squash, 1).translate(0, Math.fround(radius * squash), 0);
  return fromGeometry(parent, name, geometry, options);
}

export function prism(parent: ModelNode, name: string, options: Sized) {
  const [width, height, depth] = options.size;
  const w = width / 2;
  const d = depth / 2;
  return mesh(parent, name, {
    ...options,
    positions: [[-w, 0, d], [-w, 0, -d], [-w, height, 0], [w, 0, d], [w, 0, -d], [w, height, 0]],
    faces: [[0, 2, 1], [3, 4, 5], [0, 1, 4], [0, 4, 3], [0, 3, 5], [0, 5, 2], [1, 2, 5], [1, 5, 4]],
  });
}

export function extrude(parent: ModelNode, name: string, options: Painted & { polygon: readonly Vec2[]; height: number }) {
  const shape = new Shape();
  for (const [index, [x, z]] of options.polygon.entries()) {
    if (index === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  }
  const geometry = new ExtrudeGeometry(shape, { depth: options.height, bevelEnabled: false });
  // Map the shape's XY plane and extrusion axis onto the model's XZ plane and +Y.
  const positions = geometry.getAttribute("position");
  for (let i = 0; i < positions.count; i++) {
    positions.setXYZ(i, positions.getX(i), positions.getZ(i), -positions.getY(i));
  }
  return fromGeometry(parent, name, geometry, options);
}

export function mesh(
  parent: ModelNode, name: string,
  { positions, faces, color, ...transform }: Painted & { positions: readonly Vec3[]; faces: readonly Vec3[] },
) {
  const triangles = faces.map((indices) => {
    const [a, b, c] = indices.map((index) => positions[index]);
    if (!a || !b || !c) throw new Error(`${name}: triangle index out of bounds`);
    return { vertices: [new Vector3(...a), new Vector3(...b), new Vector3(...c)] as Triangle, finish: { swatch: color } };
  });
  const result = group(parent, name, transform);
  result.faces = triangles;
  return result;
}

export function paint(node: ModelNode, swatch: Swatch, filter?: FaceFilter) {
  for (const face of node.faces) {
    if (!filter || filter({ normal: faceNormal(face.vertices).toArray() })) face.finish = { swatch };
  }
  return node;
}

export function tile(node: ModelNode, name: string, filter?: FaceFilter, { rotate = 0 } = {}) {
  for (const face of node.faces) {
    if (!filter || filter({ normal: faceNormal(face.vertices).toArray() })) face.finish = { tile: name, rotate };
  }
  return node;
}

// Mark faces for smooth shading: organic shapes (leaf clumps, boulders) read
// round under the toon light ramp. Faces more than 80° apart stay creased.
export function smooth(node: ModelNode, filter?: FaceFilter) {
  for (const face of node.faces) {
    if (!filter || filter({ normal: faceNormal(face.vertices).toArray() })) face.smooth = true;
  }
  return node;
}

export function rng(seed: number) {
  let state = seed >>> 0;
  // Mulberry32 uses 32-bit arithmetic so results match across JS runtimes.
  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = Math.imul(state ^ (state >>> 15), state | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 2 ** 32;
  }

  return {
    next,
    range: (min: number, max: number) => min + (max - min) * next(),
    pick<T>(items: readonly T[]): T {
      if (!items.length) throw new Error("Cannot pick from an empty array");
      return items[Math.floor(next() * items.length)];
    },
  };
}

export function jitter(node: ModelNode, random: ReturnType<typeof rng>, amount: number) {
  const displaced = new Map<string, Vector3>();
  for (const face of node.faces) {
    for (const point of face.vertices) {
      // Keep duplicated face vertices together, including the seam of a round primitive.
      const key = point.toArray().map((coordinate) => Math.round(coordinate * 1e7)).join(",");
      let position = displaced.get(key);
      if (!position) {
        position = new Vector3(
          point.x + random.range(-amount, amount),
          point.y === 0 ? 0 : point.y + random.range(-amount, amount),
          point.z + random.range(-amount, amount),
        );
        displaced.set(key, position);
      }
      point.copy(position);
    }
  }
  return node;
}

export function array(node: ModelNode, { count, offset }: { count: number; offset: Vec3 }) {
  if (!node.parent || node.children.length || !node.faces.length) throw new Error("Array requires a leaf mesh");
  if (!Number.isInteger(count) || count < 1) throw new Error("Array count must be a positive integer");

  const copies = [node];
  for (let i = 1; i < count; i++) {
    const at = new Vector3(...node.at).addScaledVector(new Vector3(...offset), i).toArray();
    const copy = group(node.parent, uniqueName(node.parent, node.name), { at });
    copy.rotation.copy(node.rotation);
    copy.scale = node.scale;
    copy.faces = node.faces.map(({ vertices: [a, b, c], finish, smooth }) => ({
      vertices: [a.clone(), b.clone(), c.clone()],
      finish,
      smooth,
    }));
    copies.push(copy);
  }
  return copies;
}

export function merge(parent: ModelNode, name: string, nodes: readonly ModelNode[]) {
  const sources = new Set(nodes);
  if (!sources.size || nodes.some((node) => node.parent !== parent || node.children.length || !node.faces.length)) {
    throw new Error("Merge requires sibling leaf meshes");
  }
  const merged = group(parent, name);
  for (const node of sources) {
    const matrix = localMatrix(node);
    const mirrored = matrix.determinant() < 0;
    for (const { vertices: [a, b, c], finish, smooth } of node.faces) {
      const corners = mirrored ? [a, c, b] : [a, b, c];
      const vertices = corners.map((point) => point.clone().applyMatrix4(matrix)) as Triangle;
      merged.faces.push({ vertices, finish, smooth });
    }
    node.parent = null;
  }
  parent.children = parent.children.filter((node) => !sources.has(node));
  return merged;
}
