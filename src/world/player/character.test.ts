import { expect, it } from "vitest";
import {
  BufferGeometry, CircleGeometry, Float32BufferAttribute, Group, Int16BufferAttribute, Mesh,
  MeshLambertMaterial, PlaneGeometry, Vector3,
} from "three";
import { createCharacter } from "./character";
import { expressionForPose } from "./poses";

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

it("switches the head's expression triangles inside the same skinned draw", () => {
  const scene = new Group();
  const root = new Group();
  root.name = "j_root";
  scene.add(root);
  const body = new PlaneGeometry();
  root.add(new Mesh(body));
  const head = new Group();
  head.name = "j_head";
  root.add(head);
  const grin = new Mesh(new CircleGeometry(1, 3));
  grin.name = "face_grin";
  head.add(grin);
  const neutral = new Mesh(new PlaneGeometry());
  neutral.name = "face_neutral";
  head.add(neutral);

  const { mesh, setExpression } = createCharacter(scene, new MeshLambertMaterial());
  const { geometry } = mesh;
  const index = geometry.getIndex()!;
  const visible = () => Array.from(index.array.subarray(0, geometry.drawRange.count));
  const neutralIndices = visible();
  expect(neutralIndices).toEqual([
    ...body.index!.array, ...Array.from(neutral.geometry.index!.array, (i) => i + 9),
  ]);
  expect(geometry.getAttribute("skinIndex").getX(9)).toBe(1);
  expect(geometry.groups).toHaveLength(0);

  setExpression("grin");
  expect(visible()).toEqual([...body.index!.array, ...Array.from(grin.geometry.index!.array, (i) => i + 4)]);
  expect(index.updateRanges).toEqual([{ start: 6, count: 9 }]);
  const grinVersion = index.version;
  setExpression("grin");
  expect(index.version).toBe(grinVersion);
  setExpression(expressionForPose("run"));
  expect(visible()).toEqual(neutralIndices);
});
