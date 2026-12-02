import { describe, expect, it } from "vitest";
import { toGltf } from "../art/lib/mw/document";
import { box, colliderBox, group, model } from "../art/lib/mw";
import { validateGlb } from "./validateGlb";

const cells = { wood_2: [2, 0] } as const;

function fixture() {
  const root = model("test");
  const parent = group(root, "parent");
  box(parent, "box", { size: [1, 0.125, 1], color: "wood_2" });
  colliderBox(root, { at: [0, 0, 0], size: [100, 100] });
  colliderBox(root, { at: [0, 0, 0], size: [100, 100] });

  const doc = toGltf(root, cells);
  const gltfRoot = doc.getRoot();
  const mesh = gltfRoot.listMeshes()[0];
  const primitive = mesh.listPrimitives()[0];
  const nodes = Object.fromEntries(gltfRoot.listNodes().map((node) => [node.getName(), node]));
  return { doc, gltfRoot, mesh, primitive, nodes };
}

describe("validateGlb", () => {
  it("accepts palette-only geometry with suffixed empty collider nodes", () => {
    expect(validateGlb(fixture().doc, cells, "small")).toEqual({ triangles: 12, size: [1, 0.125, 1] });
  });

  it("allows off-ground decals", () => {
    const { doc, nodes } = fixture();
    nodes.parent.setTranslation([0, 2, 0]);
    expect(validateGlb(doc, cells, "decal").triangles).toBe(12);
  });

  it.each([
    ["extra material", ({ doc }) => doc.createMaterial("extra"), /exactly one material/],
    ["material name", ({ gltfRoot }) => gltfRoot.listMaterials()[0].setName("other"), /exactly one material/],
    ["unused world material", ({ primitive }) => primitive.setMaterial(null), /expected the world material/],
    ["texture", ({ doc }) => doc.createTexture().setMimeType("image/png").setImage(new Uint8Array([0])), /Textures are not allowed/],
    ["UV0", ({ primitive }) => primitive.setAttribute("TEXCOORD_0", null), /both UV sets/],
    ["UV1", ({ primitive }) => primitive.setAttribute("TEXCOORD_1", null), /both UV sets/],
    ["fractional UV1", ({ primitive }) => primitive.getAttribute("TEXCOORD_1")!.setElement(0, [2.5, 0]), /must name an atlas cell/],
    ["unassigned UV1", ({ primitive }) => primitive.getAttribute("TEXCOORD_1")!.setElement(0, [3, 0]), /must name an atlas cell/],
    ["unsafe node name", ({ nodes }) => nodes.box.setName("box.corner"), /Invalid node name/],
    ["reserved collider name", ({ nodes }) => nodes.col_box.setName("col_sphere"), /Invalid node name/],
    ["missing special ID", ({ nodes }) => nodes.col_box.setName("ix"), /Invalid node name/],
    ["duplicate name", ({ nodes }) => nodes.box.setName("parent"), /Duplicate node name/],
    ["nonempty anchor", ({ nodes }) => nodes.box.setName("ix_bench"), /Expected an empty anchor/],
    ["joint on a prop", ({ nodes }) => nodes.col_box.setName("j_head"), /requires the character category/],
    ["non-triangles", ({ primitive }) => primitive.setMode(1), /expected triangle geometry/],
    ["ground origin", ({ nodes }) => nodes.parent.setTranslation([0, 0.1, 0]), /ground origin/],
    ["bounding box", ({ nodes }) => nodes.parent.setScale([3, 1, 1]), /bounding box/],
    ["triangle budget", ({ doc, mesh, nodes }) => {
      for (let i = 0; i < 25; i++) nodes.parent.addChild(doc.createNode(`copy_${i}`).setMesh(mesh));
    }, /triangle budget: found 312/],
    ["missing default scene", ({ gltfRoot }) => gltfRoot.setDefaultScene(null), /Missing default scene/],
  ] satisfies [string, (data: ReturnType<typeof fixture>) => unknown, RegExp][])(
    "rejects %s",
    (_, corrupt, error) => {
      const data = fixture();
      corrupt(data);
      expect(() => validateGlb(data.doc, cells, "small")).toThrow(error);
    },
  );
});
