import { Primitive, type Node } from "@gltf-transform/core";
import { Color, Vector3 } from "three";
import palette from "../../palette/palette.json";
import { gltfIo } from "./gltfIo";
import { group, uniqueName, walk, type Face, type ModelNode } from "./nodes";
import { swatches } from "./swatches";

function sourceFaces(primitive: Primitive): Face[] {
  const pos = primitive.getAttribute("POSITION");
  const indices = primitive.getIndices();
  const mode = primitive.getMode();
  const { TRIANGLES, TRIANGLE_STRIP, TRIANGLE_FAN } = Primitive.Mode;
  if (!pos || ![TRIANGLES, TRIANGLE_STRIP, TRIANGLE_FAN].includes(mode) || primitive.listTargets().length) {
    throw new Error("Expected static triangle geometry");
  }

  const [r, g, b] = primitive.getMaterial()?.getBaseColorFactor() ?? [1, 1, 1];
  const finish = { sourceColor: [r, g, b] as const };
  const vertexAt = (offset: number) => {
    const index = indices ? indices.getScalar(offset) : offset;
    const [x, y, z] = pos.getElement(index, [0, 0, 0]);
    return new Vector3(x, y, z);
  };
  const count = indices?.getCount() ?? pos.getCount();
  const faces: Face[] = [];
  if (mode === TRIANGLES && count % 3 !== 0) throw new Error("Incomplete triangle");
  for (let i = 0; i + 2 < count; i += mode === TRIANGLES ? 3 : 1) {
    const a = vertexAt(mode === TRIANGLE_FAN ? 0 : i);
    const b = vertexAt(i + 1);
    const c = vertexAt(i + 2);
    // Triangle strips may repeat vertices to connect independent strips.
    if (mode === TRIANGLE_STRIP && (a.equals(b) || a.equals(c) || b.equals(c))) continue;
    faces.push({ finish, vertices: mode === TRIANGLE_STRIP && i % 2 ? [b, a, c] : [a, b, c] });
  }
  return faces;
}

function copyNode(parent: ModelNode, source: Node) {
  if (source.getSkin()) throw new Error("Expected an unskinned model");

  const name = source.getName().toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  const node = group(parent, uniqueName(parent, name ? `import_${name}` : "import_node"), {
    at: source.getTranslation(),
  });
  node.rotation.fromArray(source.getRotation());
  node.scale = source.getScale();
  node.faces = source.getMesh()?.listPrimitives().flatMap(sourceFaces) ?? [];
  for (const child of source.listChildren()) copyNode(node, child);
}

export async function importGltf(parent: ModelNode, path: string) {
  const io = await gltfIo();
  const root = (await io.read(path)).getRoot();
  const scene = root.getDefaultScene() ?? root.listScenes()[0];
  if (!scene) throw new Error(`${path}: missing glTF scene`);
  if (root.listAnimations().length) throw new Error(`${path}: expected a static glTF model`);

  const imported = group(parent, uniqueName(parent, "imported"));
  for (const child of scene.listChildren()) copyNode(imported, child);
  return imported;
}

const hexColours = Object.fromEntries(
  Object.entries(palette).flatMap(([ramp, colours]) => colours.map((hex, shade) => [`${ramp}_${shade}`, hex])),
);
const paletteColours = swatches.map((swatch) => {
  const { r, g, b } = new Color(hexColours[swatch]).convertLinearToSRGB();
  return { swatch, rgb: new Vector3(r, g, b) };
});

export function remapToPalette(node: ModelNode) {
  for (const child of walk(node)) {
    for (const face of child.faces) {
      if (!("sourceColor" in face.finish)) continue;
      const { r, g, b } = new Color(...face.finish.sourceColor).convertLinearToSRGB();
      const rgb = new Vector3(r, g, b);
      let nearest = paletteColours[0].swatch;
      let minDistance = Infinity;
      for (const { swatch, rgb: candidate } of paletteColours) {
        const distance = candidate.distanceToSquared(rgb);
        if (distance < minDistance) {
          nearest = swatch;
          minDistance = distance;
        }
      }
      face.finish = { swatch: nearest };
    }
  }
  return node;
}
