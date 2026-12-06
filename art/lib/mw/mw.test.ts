import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Document, NodeIO } from "@gltf-transform/core";
import { getBounds } from "@gltf-transform/functions";
import { Color, Vector3 } from "three";
import { describe, expect, it } from "vitest";
import palette from "../../palette/palette.json";
import { toGltf } from "./document";
import {
  array, box, colliderBox, colliderCircle, cone, cutaway, cylinder, extrude, fx, group, importGltf,
  interact, jitter, joint, merge, mesh, model, paint, prism, remapToPalette, rng, smooth, sphere, spawn, strut, tile, zone,
} from "./index";
import { swatches } from "./swatches";

const cells = {
  wood_1: [1, 0],
  wood_2: [2, 0],
  wood_3: [3, 0],
  tile_planks: [4, 8],
} as const;
const color = "wood_2" as const;

describe("primitives", () => {
  const cases = [
    ["box", (root: ReturnType<typeof model>) => box(root, "shape", { size: [2, 1, 2], color }), 12],
    ["cylinder", (root: ReturnType<typeof model>) => cylinder(root, "shape", { radius: 1, height: 1, sides: 8, color }), 32],
    ["cone", (root: ReturnType<typeof model>) => cone(root, "shape", { radius: 1, height: 1, sides: 8, color }), 16],
    ["prism", (root: ReturnType<typeof model>) => prism(root, "shape", { size: [2, 1, 2], color }), 8],
    ["extrude", (root: ReturnType<typeof model>) => extrude(root, "shape", {
      polygon: [[-1, -1], [1, -1], [1, 1], [-1, 1]], height: 1, color,
    }), 12],
    ["sphere", (root: ReturnType<typeof model>) => sphere(root, "shape", { radius: 1, squash: 0.5, color }), 32],
    ["mesh", (root: ReturnType<typeof model>) => mesh(root, "shape", {
      positions: [[-1, 0, -1], [1, 0, -1], [-1, 1, 1]], faces: [[0, 1, 2]], color,
    }), 1],
  ] as const;

  it.each(cases)("%s writes base-centred geometry with flat normals", (_, create, triangleCount) => {
    const root = model("test");
    const shape = create(root);
    const doc = toGltf(root, cells);
    const { min, max } = getBounds(doc.getRoot().getDefaultScene()!);
    expect(min).toEqual([-1, 0, -1]);
    expect(max).toEqual([1, 1, 1]);
    const primitive = doc.getRoot().listMeshes()[0].listPrimitives()[0];
    const normals = primitive.getAttribute("NORMAL")!;
    expect(normals.getCount()).toBe(triangleCount * 3);
    for (const [i, face] of shape.faces.entries()) {
      const expected = normals.getElement(i * 3, [0, 0, 0]);
      const centroid = face.vertices.reduce((sum, point) => sum.add(point), new Vector3()).divideScalar(3);
      if (triangleCount > 1) {
        expect(centroid.sub(new Vector3(0, 0.25, 0)).dot(new Vector3(...expected))).toBeGreaterThan(0);
      }
      expect(normals.getElement(i * 3 + 1, [0, 0, 0])).toEqual(expected);
      expect(normals.getElement(i * 3 + 2, [0, 0, 0])).toEqual(expected);
    }
  });

  it("smooths marked sides through merge and keeps the caps creased", () => {
    const root = model("test");
    smooth(cylinder(root, "trunk", { radius: 1, height: 1, sides: 8, color }), ({ normal }) => Math.abs(normal[1]) < 0.5);
    box(root, "block", { size: [1, 1, 1], at: [3, 0, 0], color });
    merge(root, "merged", root.children);

    const primitive = toGltf(root, cells).getRoot().listMeshes()[0].listPrimitives()[0];
    const position = primitive.getAttribute("POSITION")!;
    const normals = primitive.getAttribute("NORMAL")!;
    let smoothSides = 0;
    for (let i = 0; i < normals.getCount(); i++) {
      const [px, py, pz] = position.getElement(i, [0, 0, 0]);
      const [nx, ny, nz] = normals.getElement(i, [0, 0, 0]);
      if (px > 2) {
        // The unmarked box keeps axis-aligned face normals.
        expect([nx, ny, nz].filter((value) => Math.abs(value) > 0.999)).toHaveLength(1);
      } else if (Math.abs(ny) < 0.01) {
        // Smoothed side normals point straight out through their own vertex.
        expect(nx * px + nz * pz).toBeCloseTo(Math.hypot(px, pz), 4);
        smoothSides++;
      } else {
        expect(Math.abs(ny)).toBeCloseTo(1);
        expect(py === 0 || py === 1).toBe(true);
      }
    }
    expect(smoothSides).toBe(8 * 6);
  });

  it("spans a strut between its end centres and rolls its facets around the axis", () => {
    const root = model("test");
    const bar = strut(root, "bar", { from: [-1, 0.25, 0], to: [1, 0.25, 0], radius: 0.25, sides: 8, roll: 22.5, color });
    const points = bar.faces.flatMap(({ vertices }) => vertices);
    const xs = points.map(({ x }) => x);
    const ys = points.map(({ y }) => y);
    expect(Math.min(...xs)).toBeCloseTo(-1);
    expect(Math.max(...xs)).toBeCloseTo(1);
    // Rolled half a facet, a flat face rests at the bottom instead of an edge.
    expect(Math.min(...ys)).toBeCloseTo(0.25 - 0.25 * Math.cos(Math.PI / 8));
    expect(points.filter(({ y }) => Math.abs(y - Math.min(...ys)) < 1e-6).length).toBeGreaterThanOrEqual(4);
    expect(() => strut(root, "point", { from: [0, 0, 0], to: [0, 0, 0], radius: 1, sides: 6, color })).toThrow();
  });

  it("rejects degenerate faces", () => {
    const root = model("test");
    mesh(root, "flat", { positions: [[0, 0, 0], [1, 0, 0], [2, 0, 0]], faces: [[0, 1, 2]], color });
    expect(() => toGltf(root, cells)).toThrow("non-zero area");
  });

  it("repeats and merges geometry with its authored transforms and finish", () => {
    const root = model("test");
    const shape = box(root, "board", { size: [2, 1, 1], at: [1, 0, 0], rotY: 90, color });
    paint(shape, "wood_3");
    const copies = array(shape, { count: 3, offset: [0, 1, 0] });
    expect(copies.map((node) => [node.name, node.at[1]])).toEqual([["board", 0], ["board_001", 1], ["board_002", 2]]);
    const merged = merge(root, "boards", copies);
    expect(root.children).toEqual([merged]);
    expect(merged.faces).toHaveLength(36);
    expect(merged.faces.every((face) => "swatch" in face.finish && face.finish.swatch === "wood_3")).toBe(true);
    const scene = toGltf(root, cells).getRoot().getDefaultScene()!;
    const { min, max } = getBounds(scene);
    expect(min.map((v) => Math.round(v * 10))).toEqual([5, 0, -10]);
    expect(max.map((v) => Math.round(v * 10))).toEqual([15, 30, 10]);
  });

  it("jitters reproducibly, preserving coincident vertices and the base plane", () => {
    const root = model("test");
    const make = (seed: number) => jitter(box(root, "box", { size: [1, 0.3, 1], color }), rng(seed), 0.02);
    const positions = (node: ReturnType<typeof make>) => node.faces.flatMap(({ vertices }) => vertices.map((v) => v.toArray()));
    const a = positions(make(1));
    expect(a).toEqual(positions(make(1)));
    expect(a).not.toEqual(positions(make(2)));
    expect(new Set(a.map((point) => point.join(","))).size).toBe(8);
    expect(Math.min(...a.map((point) => point[1]))).toBe(0);
    expect(rng(1).pick(["only"])).toBe("only");
  });
});

describe("painting and UVs", () => {
  it("uses the current palette swatches", () => {
    expect(swatches).toEqual(
      Object.entries(palette).flatMap(([ramp, colours]) => colours.map((_, shade) => `${ramp}_${shade}`)),
    );
  });

  it("writes exact cell IDs and projects a rotated tile across model-space metres", () => {
    const root = model("test");
    const parent = group(root, "translated", { at: [5, 0, 3], rotY: 90 });
    const panel = box(parent, "panel", { size: [2, 1, 3], color });
    paint(panel, "wood_1", ({ normal }) => normal[1] < -0.5);
    tile(panel, "planks", ({ normal }) => normal[1] > 0.5, { rotate: 90 });

    const primitive = toGltf(root, cells).getRoot().listMeshes()[0].listPrimitives()[0];
    const normals = primitive.getAttribute("NORMAL")!;
    const uv = primitive.getAttribute("TEXCOORD_0")!;
    const uv1 = primitive.getAttribute("TEXCOORD_1")!;
    const tileUV: number[][] = [];
    for (let i = 0; i < uv.getCount(); i++) {
      const [, y] = normals.getElement(i, [0, 0, 0]);
      if (y > 0.5) {
        expect(uv1.getElement(i, [0, 0])).toEqual([4, 8]);
        tileUV.push(uv.getElement(i, [0, 0]));
      } else {
        expect(uv1.getElement(i, [0, 0])).toEqual(y < -0.5 ? [1, 0] : [2, 0]);
        expect(uv.getElement(i, [0, 0])).toEqual([0, 0]);
      }
    }
    const [u, v] = [0, 1].map((i) => tileUV.map((point) => point[i]));
    expect(Math.min(...u)).toBeCloseTo(-4);
    expect(Math.max(...u)).toBeCloseTo(-2);
    expect(Math.min(...v)).toBeCloseTo(-6.5);
    expect(Math.max(...v)).toBeCloseTo(-3.5);
  });
});

describe("special nodes", () => {
  it("preserves names, transforms, and empty anchors in the document", () => {
    const root = model("test");
    const at = [1, 2, 3] as const;
    interact(root, "desk", { at, radius: 1.2 });
    colliderBox(root, { at, size: [4, 2], rotY: 90 });
    colliderBox(root, { at, size: [2, 6] });
    colliderCircle(root, { at, radius: 1.5 });
    const roof = cutaway(box(root, "roof", { size: [1, 1, 1], color }), "roof");
    fx(roof, "chimney", { at });
    zone(root, "interior", { at, size: [2, 4, 6] });
    spawn(root, "door_outside", { at, facingDeg: 180 });
    joint(root, "head", { at });

    const nodes = toGltf(root, cells).getRoot().listNodes();
    const byName = new Map(nodes.map((node) => [node.getName(), node]));
    expect([...byName.keys()]).toEqual([
      "test", "ix_desk", "col_box", "col_box_001", "col_circle", "cut_roof", "geometry_cut_roof",
      "fx_chimney", "zone_interior", "spawn_door_outside", "j_head",
    ]);
    expect(byName.get("ix_desk")?.getExtras()).toEqual({ radius: 1.2 });
    expect(byName.get("col_box")?.getScale()).toEqual([2, 1, 1]);
    expect(byName.get("col_box")?.getRotation()[1]).toBeCloseTo(Math.SQRT1_2);
    expect(byName.get("col_circle")?.getScale()).toEqual([1.5, 1, 1.5]);
    expect(byName.get("zone_interior")?.getScale()).toEqual([1, 2, 3]);
    expect(byName.get("spawn_door_outside")?.getRotation()[1]).toBeCloseTo(1);
    expect(byName.get("fx_chimney")?.getTranslation()).toEqual(at);
    expect(byName.get("geometry_cut_roof")?.getMesh()).toBeTruthy();
    expect(nodes.filter((node) => node.getMesh())).toHaveLength(1);
  });
});

describe("importGltf", () => {
  it("copies transformed glTF geometry and remaps each primitive's base-colour factor", async () => {
    const temp = await mkdtemp(join(tmpdir(), "mw-gltf-"));
    try {
      const source = new Document();
      const buffer = source.createBuffer();
      const position = source.createAccessor().setBuffer(buffer).setType("VEC3")
        .setArray(new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]));
      const indices = source.createAccessor().setBuffer(buffer).setType("SCALAR").setArray(new Uint16Array([0, 1, 2]));
      const material = (hex: string) => {
        const { r, g, b } = new Color(hex);
        return source.createMaterial().setBaseColorFactor([r, g, b, 1]);
      };
      const first = source.createPrimitive().setAttribute("POSITION", position).setIndices(indices).setMaterial(material("#a76840"));
      const second = source.createPrimitive().setAttribute("POSITION", position).setMaterial(material("#d09a5a"));
      const shape = source.createMesh().addPrimitive(first).addPrimitive(second);
      source.createScene().addChild(source.createNode("Fixture.Parent").setTranslation([1, 0, 0])
        .addChild(source.createNode("ix_source").setMesh(shape).setScale([2, 1, 1])));
      const file = join(temp, "fixture.gltf");
      await new NodeIO().write(file, source);

      const root = model("test");
      const imported = await importGltf(root, file);
      expect(() => toGltf(root, cells)).toThrow("use remapToPalette()");
      remapToPalette(imported);
      const doc = toGltf(root, cells);
      expect(doc.getRoot().listMaterials().map((m) => m.getName())).toEqual(["world"]);
      expect(doc.getRoot().listNodes().map((node) => node.getName())).toEqual([
        "test", "imported", "import_fixture_parent", "import_ix_source",
      ]);
      expect(getBounds(doc.getRoot().getDefaultScene()!)).toEqual({ min: [1, 0, 0], max: [3, 1, 0] });
      const uv1 = doc.getRoot().listMeshes()[0].listPrimitives()[0].getAttribute("TEXCOORD_1");
      expect(Array.from(uv1!.getArray()!)).toEqual([2, 0, 2, 0, 2, 0, 3, 0, 3, 0, 3, 0]);
    } finally {
      await rm(temp, { recursive: true, force: true });
    }
  });
});
