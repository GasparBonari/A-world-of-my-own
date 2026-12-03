import { Document, type Buffer as GltfBuffer, type Material } from "@gltf-transform/core";
import { Matrix4, Vector3 } from "three";
import { faceNormal } from "./geometry";
import { smoothNormals } from "./smoothNormals";
import { availableName, localMatrix, walk, type ModelNode, type Triangle } from "./nodes";

export type AtlasCells = Readonly<Record<string, readonly [column: number, row: number]>>;

function tileAxes(vertices: Triangle, rotate: number) {
  const normal = faceNormal(vertices);
  const x = new Vector3(1, 0, 0);
  const z = new Vector3(0, 0, 1);
  // Project a stable model axis onto the face so a full cell is one metre on slopes too.
  const horizontal = Math.abs(normal.x) > Math.max(Math.abs(normal.y), Math.abs(normal.z)) ? z : x;
  const u = horizontal.addScaledVector(normal, -horizontal.dot(normal)).normalize();
  const v = normal.clone().cross(u);
  const angle = rotate * Math.PI / 180;
  return [u.applyAxisAngle(normal, angle), v.applyAxisAngle(normal, angle)] as const;
}

function buildMesh(
  doc: Document, buffer: GltfBuffer, material: Material, node: ModelNode, matrix: Matrix4, cells: AtlasCells,
) {
  const positions: number[] = [];
  const normals: number[] = [];
  const uv: number[] = [];
  const uv1: number[] = [];
  const smoothVertices: boolean[] = [];

  for (const { vertices, finish, smooth } of node.faces) {
    if ("sourceColor" in finish) throw new Error(`${node.name}: use remapToPalette() before exporting imported geometry`);
    const name = "swatch" in finish ? finish.swatch : `tile_${finish.tile}`;
    const cell = cells[name];
    if (!Object.hasOwn(cells, name)) throw new Error(`${node.name}: unknown atlas cell "${name}"`);
    const normal = faceNormal(vertices);
    const projected = vertices.map((vertex) => vertex.clone().applyMatrix4(matrix)) as Triangle;
    const axes = "tile" in finish ? tileAxes(projected, finish.rotate) : null;

    for (const [i, vertex] of vertices.entries()) {
      positions.push(vertex.x, vertex.y, vertex.z);
      normals.push(normal.x, normal.y, normal.z);
      smoothVertices.push(smooth === true);
      uv1.push(...cell);
      uv.push(...(axes ? [projected[i].dot(axes[0]), projected[i].dot(axes[1])] : [0, 0]));
    }
  }

  if (smoothVertices.includes(true)) smoothNormals(positions, normals, (vertex) => smoothVertices[vertex]);

  const primitive = doc.createPrimitive().setMaterial(material);
  for (const [semantic, type, data] of [
    ["POSITION", "VEC3", positions],
    ["NORMAL", "VEC3", normals],
    ["TEXCOORD_0", "VEC2", uv],
    ["TEXCOORD_1", "VEC2", uv1],
  ] as const) {
    primitive.setAttribute(semantic, doc.createAccessor().setBuffer(buffer).setType(type).setArray(new Float32Array(data)));
  }
  return doc.createMesh(node.name).addPrimitive(primitive);
}

export function toGltf(root: ModelNode, cells: AtlasCells): Document {
  const doc = new Document();
  const scene = doc.createScene(root.name);
  doc.getRoot().setDefaultScene(scene);
  const material = doc.createMaterial("world").setMetallicFactor(0);
  const buffer = doc.createBuffer();
  const names = new Set(Array.from(walk(root), (node) => node.name));

  function convert(node: ModelNode, parentMatrix: Matrix4) {
    const matrix = parentMatrix.clone().multiply(localMatrix(node));
    const result = doc.createNode(node.name)
      .setTranslation([...node.at])
      .setRotation(node.rotation.toArray())
      .setScale([...node.scale])
      .setExtras(node.extras);

    if (node.faces.length) {
      const mesh = buildMesh(doc, buffer, material, node, matrix, cells);
      // Position quantization adjusts the mesh node's transform. Keep child anchors on the authored transform.
      if (node.children.length) {
        const childName = availableName(`geometry_${node.name}`, names);
        names.add(childName);
        result.addChild(doc.createNode(childName).setMesh(mesh));
      } else {
        result.setMesh(mesh);
      }
    }
    for (const child of node.children) result.addChild(convert(child, matrix));
    return result;
  }

  scene.addChild(convert(root, new Matrix4()));
  return doc;
}

export function readAtlasCells(metadata: unknown): AtlasCells {
  if (!metadata || typeof metadata !== "object" || !("cells" in metadata)) throw new Error("Atlas has no cells");
  const { cells } = metadata;
  if (!cells || typeof cells !== "object" || Array.isArray(cells)) throw new Error("Invalid atlas cells");
  const validated: Record<string, [number, number]> = {};
  for (const [name, cell] of Object.entries(cells)) {
    if (!Array.isArray(cell) || cell.length !== 2 || !cell.every((value) => Number.isInteger(value) && value >= 0)) {
      throw new Error(`Invalid atlas cell "${name}"`);
    }
    validated[name] = [cell[0], cell[1]];
  }
  return validated;
}
