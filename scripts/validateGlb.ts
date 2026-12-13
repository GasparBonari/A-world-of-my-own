import { Primitive, type Document } from "@gltf-transform/core";
import { getBounds } from "@gltf-transform/functions";
import type { AtlasCells } from "../art/lib/mw/document";

const budgets = {
  small: { triangles: 300, size: [2, 2, 2] },
  furniture: { triangles: 800, size: [3, 3, 3] },
  vegetation: { triangles: 400, size: [6, 12, 6] },
  prop: { triangles: 1500, size: [8, 8, 8] },
  building: { triangles: 4000, size: [16, 16, 16] },
  vehicle: { triangles: 3000, size: [8, 4, 4] },
  character: { triangles: 1200, size: [1.2, 2.2, 1.2] },
  decal: { triangles: 100, size: [8, 0.2, 8] },
} as const;

export type ModelCategory = keyof typeof budgets;

const BOUNDS_TOLERANCE = 0.001;
const NODE_NAME = /^[a-z][a-z0-9]*(?:_[a-z0-9]+)*$/;
const RESERVED = /^(ix|col|cut|zone|j|fx|spawn|pick)(_|$)/;

function checkName(name: string) {
  const base = name.replace(/_?\d{3}$/, "");
  const prefix = RESERVED.exec(base)?.[1];
  if (!NODE_NAME.test(name) || (prefix &&
    (!base.startsWith(`${prefix}_`) || (prefix === "col" && base !== "col_box" && base !== "col_circle")))) {
    throw new Error(`Invalid node name "${name}"`);
  }
  return prefix;
}

export function validateGlb(doc: Document, cells: AtlasCells, category: ModelCategory) {
  const root = doc.getRoot();
  const scene = root.getDefaultScene();
  if (!scene) throw new Error("Missing default scene");

  const materials = root.listMaterials();
  if (materials.length !== 1 || materials[0].getName() !== "world") {
    throw new Error('Expected exactly one material named "world"');
  }
  if (root.listTextures().length) throw new Error("Textures are not allowed in model assets");

  const names = new Set<string>();
  for (const node of root.listNodes()) {
    const name = node.getName();
    const prefix = checkName(name);
    if (names.has(name)) throw new Error(`Duplicate node name "${name}"`);
    names.add(name);

    if (prefix && prefix !== "cut" && node.getMesh()) throw new Error(`Expected an empty anchor at "${name}"`);
    if (prefix === "j" && category !== "character") throw new Error(`Joint "${name}" requires the character category`);
  }

  const allowedCells = new Set(Object.values(cells).map((cell) => cell.join(",")));
  const meshCounts = new Map(root.listMeshes().map((mesh) => {
    let count = 0;
    for (const primitive of mesh.listPrimitives()) {
      if (primitive.getMaterial() !== materials[0]) throw new Error(`${mesh.getName()}: expected the world material`);
      const pos = primitive.getAttribute("POSITION");
      const uv = primitive.getAttribute("TEXCOORD_0");
      const uv1 = primitive.getAttribute("TEXCOORD_1");
      const vertexCount = pos?.getCount() ?? 0;
      const elementCount = primitive.getIndices()?.getCount() ?? vertexCount;
      if (!elementCount || elementCount % 3 || primitive.getMode() !== Primitive.Mode.TRIANGLES) {
        throw new Error(`${mesh.getName()}: expected triangle geometry`);
      }
      if (!uv || !uv1 || uv.getType() !== "VEC2" || uv1.getType() !== "VEC2" ||
        uv.getCount() !== vertexCount || uv1.getCount() !== vertexCount) {
        throw new Error(`${mesh.getName()}: expected both UV sets for every vertex`);
      }
      const cell: number[] = [];
      for (let i = 0; i < vertexCount; i++) {
        uv1.getElement(i, cell);
        if (!cell.every(Number.isInteger) || !allowedCells.has(cell.join(","))) {
          throw new Error(`${mesh.getName()}: UV1 vertex ${i} must name an atlas cell, got [${cell}]`);
        }
      }
      count += elementCount / 3;
    }
    return [mesh, count] as const;
  }));

  let triangles = 0;
  scene.traverse((node) => {
    const mesh = node.getMesh();
    if (mesh) triangles += meshCounts.get(mesh) ?? 0;
  });
  const budget = budgets[category];
  if (!triangles || triangles > budget.triangles) {
    throw new Error(`${category} triangle budget: found ${triangles}, expected 1–${budget.triangles}`);
  }
  const { min, max } = getBounds(scene);
  const size = max.map((value, i) => value - min[i]);
  if (size.some((value, i) => !Number.isFinite(value) || value > budget.size[i] + BOUNDS_TOLERANCE)) {
    throw new Error(`${category} bounding box [${size}] exceeds [${budget.size}]`);
  }
  if (category !== "decal" && Math.abs(min[1]) > BOUNDS_TOLERANCE) {
    throw new Error(`Expected ground origin at min.y = 0, got ${min[1]}`);
  }
  return { triangles, size };
}
