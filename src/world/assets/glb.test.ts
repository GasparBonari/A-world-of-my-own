import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { Mesh, type BufferAttribute, type BufferGeometry, type InterleavedBufferAttribute, type Object3D } from "three";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { describe, expect, it } from "vitest";
import { parseGlb } from "./glb";

const models = fileURLToPath(new URL("../../../public/assets/gen/models/", import.meta.url));
const files = existsSync(models) ? readdirSync(models).filter((file) => file.endsWith(".glb")).sort() : [];

function bytes(file: string): ArrayBuffer {
  const buffer = readFileSync(`${models}${file}`);
  return buffer.buffer.slice(buffer.byteOffset, buffer.byteOffset + buffer.byteLength) as ArrayBuffer;
}

async function reference(data: ArrayBuffer): Promise<Object3D> {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const scene = await new Promise<Object3D>((resolve, reject) => loader.parse(data, "", (gltf) => resolve(gltf.scene), reject));
  // GLTFLoader de-duplicates names across the scene and nodes, so a root node
  // named like its scene becomes `<name>_1`. parseGlb keeps the authored name.
  for (const root of scene.children) if (root.name === `${scene.name}_1`) root.name = scene.name;
  return scene;
}

function attribute(value: BufferAttribute | InterleavedBufferAttribute) {
  const components = Array.from({ length: value.count * value.itemSize }, (_, index) =>
    value.getComponent(Math.floor(index / value.itemSize), index % value.itemSize));
  return { itemSize: value.itemSize, normalized: value.normalized, interleaved: "isInterleavedBufferAttribute" in value, components };
}

/** Everything world code reads from a loaded model. Materials are replaced, so they're left out. */
function describeTree(object: Object3D): unknown {
  const geometry: BufferGeometry | null = object instanceof Mesh ? object.geometry : null;
  return {
    name: object.name,
    mesh: object instanceof Mesh,
    userData: object.userData,
    transform: [...object.position.toArray(), ...object.quaternion.toArray(), ...object.scale.toArray()],
    geometry: geometry && {
      attributes: Object.fromEntries(Object.entries(geometry.attributes).map(([name, value]) => [name, attribute(value)])),
      index: geometry.index && Array.from(geometry.index.array),
      box: geometry.boundingBox?.min.toArray().concat(geometry.boundingBox.max.toArray()),
      sphere: geometry.boundingSphere && [...geometry.boundingSphere.center.toArray(), geometry.boundingSphere.radius],
    },
    children: object.children.map(describeTree),
  };
}

describe.skipIf(files.length === 0)("parseGlb (needs `npm run gen`)", () => {
  it.each(files)("reads %s like three's GLTFLoader", async (file) => {
    const [ours, theirs] = await Promise.all([parseGlb(bytes(file)), reference(bytes(file))]);
    expect(describeTree(ours.scene)).toEqual(describeTree(theirs));
  });

  it("refuses features the world doesn't support", async () => {
    const data = new Uint8Array(bytes(files[0]));
    data[0] = 0;
    await expect(parseGlb(data.buffer)).rejects.toThrow("GLB: unsupported container");
  });
});
