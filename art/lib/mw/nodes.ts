import { Matrix4, Quaternion, Vector3 } from "three";
import type { Swatch } from "./swatches";

export type Vec2 = readonly [number, number];
export type Vec3 = readonly [number, number, number];
export type Params = Readonly<Record<string, number | undefined>>;
export type Transform = { at?: Vec3; rotY?: number };

export type Finish =
  | { swatch: Swatch }
  | { tile: string; rotate: number }
  | { sourceColor: Vec3 };

export type Triangle = [Vector3, Vector3, Vector3];
// `smooth` faces share averaged normals with coincident smooth faces on export.
export type Face = { vertices: Triangle; finish: Finish; smooth?: boolean };
export type ModelNode = {
  name: string;
  parent: ModelNode | null;
  children: ModelNode[];
  at: Vec3;
  rotation: Quaternion;
  scale: Vec3;
  faces: Face[];
  extras: Record<string, number>;
};

function node(name: string, parent: ModelNode | null, { at = [0, 0, 0], rotY = 0 }: Transform) {
  const rotation = new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), rotY * Math.PI / 180);
  const result: ModelNode = {
    name, parent, children: [], at, rotation, scale: [1, 1, 1], faces: [], extras: {},
  };
  parent?.children.push(result);
  return result;
}

export function model(name: string): ModelNode {
  return node(name, null, {});
}

export function group(parent: ModelNode, name: string, transform: Transform = {}): ModelNode {
  return node(name, parent, transform);
}

export function localMatrix(node: ModelNode): Matrix4 {
  return new Matrix4().compose(
    new Vector3(...node.at), node.rotation, new Vector3(...node.scale),
  );
}

export function* walk(node: ModelNode): Generator<ModelNode> {
  yield node;
  for (const child of node.children) yield* walk(child);
}

export function uniqueName(parent: ModelNode, name: string): string {
  let root = parent;
  while (root.parent) root = root.parent;
  const names = new Set(Array.from(walk(root), (node) => node.name));
  return availableName(name, names);
}

export function availableName(name: string, names: ReadonlySet<string>): string {
  let candidate = name;
  for (let suffix = 1; names.has(candidate); suffix++) {
    candidate = `${name}_${String(suffix).padStart(3, "0")}`;
  }
  return candidate;
}

export function interact(parent: ModelNode, id: string, { at, radius }: { at: Vec3; radius: number }) {
  const anchor = group(parent, `ix_${id}`, { at });
  anchor.extras.radius = radius;
  return anchor;
}

/** A part the player carries away: the runtime hides its vertices while it is carried. */
export function pickup(parent: ModelNode, id: string, transform: Transform) {
  return group(parent, `pick_${id}`, transform);
}

export function colliderBox(parent: ModelNode, { at, size, rotY }: Transform & { at: Vec3; size: Vec2 }) {
  const collider = group(parent, uniqueName(parent, "col_box"), { at, rotY });
  collider.scale = [size[0] / 2, 1, size[1] / 2];
  return collider;
}

export function colliderCircle(parent: ModelNode, { at, radius }: { at: Vec3; radius: number }) {
  const collider = group(parent, uniqueName(parent, "col_circle"), { at });
  collider.scale = [radius, 1, radius];
  return collider;
}

export function cutaway(node: ModelNode, id: string) {
  if (!node.parent) throw new Error("A cutaway needs a parent");
  node.name = uniqueName(node.parent, `cut_${id}`);
  return node;
}

export function zone(parent: ModelNode, id: string, { at, size }: { at: Vec3; size: Vec3 }) {
  const volume = group(parent, `zone_${id}`, { at });
  volume.scale = [size[0] / 2, size[1] / 2, size[2] / 2];
  return volume;
}

export function fx(parent: ModelNode, id: string, { at }: { at: Vec3 }) {
  return group(parent, `fx_${id}`, { at });
}

export function spawn(parent: ModelNode, id: string, { at, facingDeg }: { at: Vec3; facingDeg: number }) {
  return group(parent, `spawn_${id}`, { at, rotY: facingDeg });
}

export function joint(parent: ModelNode, id: string, { at }: { at: Vec3 }) {
  return group(parent, `j_${id}`, { at });
}
