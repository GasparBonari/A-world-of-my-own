import {
  Box3,
  BufferAttribute,
  BufferGeometry,
  FileLoader,
  Group,
  InterleavedBuffer,
  InterleavedBufferAttribute,
  Loader,
  Mesh,
  Object3D,
  Sphere,
  Vector3,
} from "three";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

/*
 * A reader for the GLBs our own generators write (scripts/build-assets.ts),
 * replacing three's general GLTFLoader to keep the world chunk in budget (D71).
 * It reads one scene of named nodes with TRS and extras, one triangle
 * primitive per mesh, and EXT_meshopt_compression + KHR_mesh_quantization
 * buffers. Anything else throws, and build-assets runs it on every model, so
 * an unsupported feature fails `npm run gen` rather than the browser.
 * Materials are ignored: every world mesh gets the shared WorldMaterial.
 */

type Json = {
  scene?: number;
  scenes: { name?: string; nodes: number[] }[];
  nodes: { name?: string; children?: number[]; mesh?: number; translation?: number[]; rotation?: number[]; scale?: number[]; extras?: object; matrix?: unknown; skin?: unknown; camera?: unknown }[];
  meshes: { primitives: { attributes: Record<string, number>; indices?: number; mode?: number; targets?: unknown }[] }[];
  accessors: { bufferView?: number; byteOffset?: number; componentType: number; normalized?: boolean; count: number; type: string; min?: number[]; max?: number[]; sparse?: unknown }[];
  bufferViews: { byteOffset?: number; byteLength: number; byteStride?: number; extensions?: { EXT_meshopt_compression?: { byteOffset?: number; byteLength: number; byteStride: number; count: number; mode: "ATTRIBUTES" | "TRIANGLES" | "INDICES"; filter?: "NONE" } } }[];
  extensionsRequired?: string[];
};

export type GlbFile = { scene: Group };

const ATTRIBUTES: Record<string, string> = { POSITION: "position", NORMAL: "normal", TEXCOORD_0: "uv", TEXCOORD_1: "uv1" };
const ITEM_SIZE: Record<string, number> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const COMPONENTS = { 5121: Uint8Array, 5122: Int16Array, 5123: Uint16Array, 5125: Uint32Array, 5126: Float32Array } as const;
const NORMAL_SCALE: Record<number, number> = { 5121: 1 / 255, 5122: 1 / 32767, 5123: 1 / 65535 };
const SUPPORTED = new Set(["EXT_meshopt_compression", "KHR_mesh_quantization"]);

function fail(what: string): never {
  throw new Error(`GLB: unsupported ${what}`);
}

/** Parses a GLB into a scene shaped like GLTFLoader's: nodes with meshes are Meshes. */
export async function parseGlb(data: ArrayBuffer): Promise<GlbFile> {
  const view = new DataView(data);
  if (view.getUint32(0, true) !== 0x46546c67 || view.getUint32(4, true) !== 2) fail("container");
  const jsonLength = view.getUint32(12, true);
  const json = JSON.parse(new TextDecoder().decode(new Uint8Array(data, 20, jsonLength))) as Json;
  const binStart = 20 + jsonLength + 8;
  for (const name of json.extensionsRequired ?? []) if (!SUPPORTED.has(name)) fail(name);

  await MeshoptDecoder.ready;
  const views = json.bufferViews.map((bufferView) => {
    const meshopt = bufferView.extensions?.EXT_meshopt_compression;
    if (!meshopt) return data.slice(binStart + (bufferView.byteOffset ?? 0), binStart + (bufferView.byteOffset ?? 0) + bufferView.byteLength);
    if ((meshopt.filter ?? "NONE") !== "NONE") fail(`meshopt filter ${meshopt.filter}`);
    const target = new Uint8Array(meshopt.count * meshopt.byteStride);
    const source = new Uint8Array(data, binStart + (meshopt.byteOffset ?? 0), meshopt.byteLength);
    MeshoptDecoder.decodeGltfBuffer(target, meshopt.count, meshopt.byteStride, source, meshopt.mode);
    return target.buffer;
  });

  // Strided accessors share one InterleavedBuffer per bufferView slice, as in GLTFLoader.
  const interleaved = new Map<string, InterleavedBuffer>();
  const accessor = (index: number) => {
    const { bufferView, byteOffset = 0, componentType, normalized = false, count, type, sparse } = json.accessors[index];
    const TypedArray = COMPONENTS[componentType as keyof typeof COMPONENTS];
    if (bufferView === undefined || sparse || !TypedArray) fail(`accessor ${index}`);
    const itemSize = ITEM_SIZE[type];
    const stride = json.bufferViews[bufferView].byteStride;
    const elementBytes = TypedArray.BYTES_PER_ELEMENT;
    if (!stride || stride === elementBytes * itemSize) {
      return new BufferAttribute(new TypedArray(views[bufferView], byteOffset, count * itemSize), itemSize, normalized);
    }
    const slice = Math.floor(byteOffset / stride);
    const key = `${bufferView}:${componentType}:${slice}:${count}`;
    let buffer = interleaved.get(key);
    if (!buffer) {
      buffer = new InterleavedBuffer(new TypedArray(views[bufferView], slice * stride, (count * stride) / elementBytes), stride / elementBytes);
      interleaved.set(key, buffer);
    }
    return new InterleavedBufferAttribute(buffer, itemSize, (byteOffset % stride) / elementBytes, normalized);
  };

  const geometries = json.meshes.map(({ primitives }, meshIndex) => {
    const [primitive] = primitives;
    if (primitives.length !== 1 || (primitive.mode ?? 4) !== 4 || primitive.targets) fail(`mesh ${meshIndex}`);
    const geometry = new BufferGeometry();
    for (const [name, index] of Object.entries(primitive.attributes)) {
      geometry.setAttribute(ATTRIBUTES[name] ?? fail(`attribute ${name}`), accessor(index));
    }
    if (primitive.indices !== undefined) geometry.setIndex(accessor(primitive.indices) as BufferAttribute);

    const { min, max, normalized, componentType } = json.accessors[primitive.attributes.POSITION];
    if (min && max) {
      const scale = normalized ? NORMAL_SCALE[componentType] : 1;
      const box = new Box3(new Vector3().fromArray(min), new Vector3().fromArray(max));
      box.min.multiplyScalar(scale);
      box.max.multiplyScalar(scale);
      geometry.boundingBox = box;
      geometry.boundingSphere = new Sphere(box.getCenter(new Vector3()), box.min.distanceTo(box.max) / 2);
    }
    return geometry;
  });

  const node = (index: number): Object3D => {
    const definition = json.nodes[index];
    if (definition.matrix || definition.skin || definition.camera) fail(`node ${index}`);
    const object = definition.mesh === undefined ? new Object3D() : new Mesh(geometries[definition.mesh]);
    if (definition.name) {
      object.name = definition.name;
      object.userData.name = definition.name;
    }
    Object.assign(object.userData, definition.extras);
    if (definition.translation) object.position.fromArray(definition.translation);
    if (definition.rotation) object.quaternion.fromArray(definition.rotation);
    if (definition.scale) object.scale.fromArray(definition.scale);
    for (const child of definition.children ?? []) object.add(node(child));
    return object;
  };

  const { name = "", nodes } = json.scenes[json.scene ?? 0];
  const scene = new Group();
  scene.name = name;
  for (const index of nodes) scene.add(node(index));
  return { scene };
}

export class GlbLoader extends Loader<GlbFile> {
  override load(
    url: string,
    onLoad: (file: GlbFile) => void,
    onProgress?: (event: ProgressEvent) => void,
    onError?: (error: unknown) => void,
  ) {
    const loader = new FileLoader(this.manager);
    loader.setResponseType("arraybuffer");
    loader.loadAsync(url, onProgress)
      .then((data) => parseGlb(data as ArrayBuffer))
      .then(onLoad, onError);
  }
}
