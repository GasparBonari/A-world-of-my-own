import { expect, it } from "vitest";
import {
  BufferGeometry, Float32BufferAttribute, Group, Int16BufferAttribute, Mesh, MeshLambertMaterial, Vector3,
} from "three";
import { createCharacter } from "./character";

it("preserves quantized geometry and atlas UVs while skinning each part to its own pivot", () => {
  const source = new BufferGeometry();
  const positions = new Int16BufferAttribute([32767, 0, 0, 0, 32767, 0, 0, 0, 0], 3, true);
  source.setAttribute("position", positions);
  source.setAttribute("normal", new Int16BufferAttribute([0, 0, 32767, 0, 0, 32767, 0, 0, 32767], 3, true));
  source.setAttribute("uv", new Float32BufferAttribute([0, 0, 1, 0, 0, 1], 2));
  source.setAttribute("uv1", new Float32BufferAttribute([5, 2, 5, 2, 5, 2], 2));
  source.setIndex([0, 1, 2]);

  const material = new MeshLambertMaterial();
  const scene = new Group();
  const root = new Group();
  root.name = "j_root";
  scene.add(root);
  root.add(new Mesh(source, material));
  const hips = new Group();
  hips.name = "j_hips";
  hips.position.y = 1;
  root.add(hips);
  const part = new Mesh(source, material);
  part.position.x = 0.25;
  part.scale.setScalar(0.25);
  hips.add(part);

  const { mesh, setPose } = createCharacter(scene, material);
  const vertex = new Vector3();
  expect(mesh.geometry.index?.count).toBe(6);
  expect(mesh.geometry.groups).toHaveLength(0);
  expect(Array.from(mesh.geometry.getAttribute("uv1").array)).toEqual([5, 2, 5, 2, 5, 2, 5, 2, 5, 2, 5, 2]);
  expect(mesh.geometry.getAttribute("skinIndex").getX(3)).toBe(1);
  expect(mesh.geometry.getAttribute("skinWeight").getX(3)).toBe(1);
  expect(mesh.getVertexPosition(3, vertex).toArray()).toEqual([0.5, 1, 0]);

  const turntable = new Group();
  turntable.position.x = 4;
  turntable.add(mesh);
  setPose({ joints: { hips: [0, 0, 90] }, lift: 0.25 });
  turntable.updateMatrixWorld(true);
  expect(mesh.getVertexPosition(0, vertex).toArray()).toEqual([1, 0.25, 0]);
  mesh.getVertexPosition(3, vertex);
  expect(vertex.x).toBeCloseTo(0);
  expect(vertex.y).toBeCloseTo(1.75);

  setPose({ joints: {} });
  turntable.updateMatrixWorld(true);
  expect(mesh.getVertexPosition(3, vertex).toArray()).toEqual([0.5, 1, 0]);
  expect(part.geometry.getAttribute("position")).toBe(positions);
  expect(hips.rotation.z).toBe(0);
});
