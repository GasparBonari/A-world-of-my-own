import {
  Bone, Euler, Float32BufferAttribute, MathUtils, Matrix4, Mesh, Quaternion, Skeleton, SkinnedMesh,
  Uint16BufferAttribute, type Material, type Object3D,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { parseNodeName } from "../assets/nodeNames";
import type { CharacterPose } from "./poseSampler";

type Joint = { bone: Bone; index: number; source: Object3D };

function bindPart(mesh: Mesh, index: number, toModel: Matrix4) {
  const geometry = mesh.geometry.clone();
  for (const name of ["position", "normal"]) {
    const attribute = geometry.getAttribute(name);
    // Applying metre-scale transforms to normalized GLB integers would clip the vertices.
    const decoded = new Float32BufferAttribute(attribute.count * 3, 3);
    for (let i = 0; i < attribute.count; i++) {
      decoded.setXYZ(i, attribute.getX(i), attribute.getY(i), attribute.getZ(i));
    }
    geometry.setAttribute(name, decoded);
  }
  const count = geometry.getAttribute("position").count;
  const indices = new Uint16BufferAttribute(count * 4, 4);
  const weights = new Float32BufferAttribute(count * 4, 4);
  for (let i = 0; i < count; i++) {
    indices.setX(i, index);
    weights.setX(i, 1);
  }
  geometry.setAttribute("skinIndex", indices);
  geometry.setAttribute("skinWeight", weights);
  return geometry.applyMatrix4(toModel);
}

export function createCharacter(scene: Object3D, material: Material) {
  scene.updateWorldMatrix(true, true);
  const sceneInverse = scene.matrixWorld.clone().invert();
  const joints = new Map<string, Joint>();
  const roots: Bone[] = [];
  const parts: { mesh: Mesh; joint: Joint }[] = [];

  function visit(node: Object3D, parent?: Joint) {
    const name = parseNodeName(node.name);
    let joint = parent;
    if (name?.prefix === "j") {
      if (joints.has(name.id)) throw new Error(`Duplicate character joint: ${name.id}`);
      const bone = new Bone();
      bone.name = node.name;
      const inverse = parent ? parent.source.matrixWorld.clone().invert() : sceneInverse;
      new Matrix4().multiplyMatrices(inverse, node.matrixWorld)
        .decompose(bone.position, bone.quaternion, bone.scale);
      if (parent) parent.bone.add(bone);
      else roots.push(bone);
      joint = { bone, index: joints.size, source: node };
      joints.set(name.id, joint);
    }
    if (node instanceof Mesh) {
      if (!joint) throw new Error(`Character part has no joint: ${node.name}`);
      parts.push({ mesh: node, joint });
    }
    for (const child of node.children) visit(child, joint);
  }

  visit(scene);
  const root = roots[0];
  if (roots.length !== 1 || root !== joints.get("root")?.bone || !parts.length) {
    throw new Error("Character needs one root joint and visible parts.");
  }

  const sources = parts.map(({ mesh, joint }) =>
    bindPart(mesh, joint.index, new Matrix4().multiplyMatrices(sceneInverse, mesh.matrixWorld)));
  const geometry = mergeGeometries(sources);
  for (const source of sources) source.dispose();
  if (!geometry) throw new Error("Character parts have incompatible geometry.");

  const rest = Array.from(joints.values(), ({ bone }) => ({ bone, rotation: bone.quaternion.clone() }));
  const mesh = new SkinnedMesh(geometry, material);
  mesh.name = "character";
  mesh.castShadow = mesh.receiveShadow = true;
  // The player's animated silhouette can extend past its bind-pose bounds.
  mesh.frustumCulled = false;
  mesh.add(root);
  mesh.bind(new Skeleton(rest.map(({ bone }) => bone)));
  const rootY = root.position.y;
  const euler = new Euler();
  const delta = new Quaternion();

  function setPose(pose: CharacterPose) {
    root.position.y = rootY + (pose.lift ?? 0);
    for (const { bone, rotation } of rest) bone.quaternion.copy(rotation);
    for (const [id, [x, y, z]] of Object.entries(pose.joints)) {
      const joint = joints.get(id);
      if (!joint) throw new Error(`Missing character joint: ${id}`);
      const radians = MathUtils.degToRad;
      delta.setFromEuler(euler.set(radians(x), radians(y), radians(z)));
      joint.bone.quaternion.multiply(delta);
    }
  }

  return { mesh, setPose };
}
