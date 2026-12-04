import { Float32BufferAttribute, type Mesh } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

export function mergeModelGeometry(meshes: readonly Mesh[]) {
  const sources = meshes.map((mesh) => {
    const geometry = mesh.geometry.clone();
    // Decode the normalized GLB attributes before baking metre-scale transforms.
    for (const name of ["position", "normal"]) {
      const attribute = geometry.getAttribute(name);
      const values = new Float32Array(attribute.count * 3);
      for (let index = 0; index < attribute.count; index++) {
        values[index * 3] = attribute.getX(index);
        values[index * 3 + 1] = attribute.getY(index);
        values[index * 3 + 2] = attribute.getZ(index);
      }
      geometry.setAttribute(name, new Float32BufferAttribute(values, 3));
    }
    return geometry.applyMatrix4(mesh.matrixWorld);
  });
  const geometry = sources.length === 1 ? sources[0] : mergeGeometries(sources);
  if (sources.length !== 1) sources.forEach((source) => source.dispose());
  if (!geometry) throw new Error("Model meshes have incompatible geometry.");
  return geometry;
}
