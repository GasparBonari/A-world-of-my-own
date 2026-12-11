import type { BufferGeometry, Group, Material, Mesh, Object3D } from "three";
import type { QualityTier } from "../../world/engine/quality";
import type { GameKit } from "../../world/gameKit";
import type { Atlas } from "../../world/materials/atlas";
import { sampleCourse, type SnowboardCourse } from "./course";
import { propGrade } from "./riding";

const chunkLength = 32;
const rowSpacing = 2;
const ahead = { low: 3, medium: 4, high: 5 };

export const courseModels = ["tree_pine", "rock", "rock_round", "rock_slab", "slalom_gate_red", "slalom_gate_blue",
  "kicker", "kicker_big", "course_flag", "finish_arch"] as const;

export function modelGeometry(kit: GameKit, source: Object3D) {
  const meshes: Mesh[] = [];
  source.updateMatrixWorld(true);
  source.traverse((node) => { if (node instanceof kit.Mesh) meshes.push(node); });
  return kit.mergeModelGeometry(meshes);
}

function snowPine(geometry: BufferGeometry, atlas: Atlas) {
  const cells = geometry.getAttribute("uv1");
  const [col, row] = atlas.cells.tile_pine;
  const [snowCol, snowRow] = atlas.cells.tile_pine_snow;
  for (let index = 0; index < cells.count; index++) {
    if (cells.getX(index) === col && cells.getY(index) === row) cells.setXY(index, snowCol, snowRow);
  }
  return geometry;
}

function snowGeometry(kit: GameKit, course: SnowboardCourse, start: number) {
  const { halfWidth } = course;
  // Give the banks snow-covered shoulders all the way into the fog.
  const outer = [28, 34, 42, 56, 76];
  const inner = Array.from({ length: halfWidth * 2 + 1 }, (_, index) => index - halfWidth);
  const offsets = [...outer.map((x) => -x).reverse(), ...inner, ...outer];
  const columns = offsets.length;
  const rows = chunkLength / rowSpacing + 1;
  const positions: number[] = [];
  const indices: number[] = [];
  for (let row = 0; row < rows; row++) {
    const distance = start + row * rowSpacing;
    for (const [col, offset] of offsets.entries()) {
      const { x, y, z } = sampleCourse(course, distance, offset);
      const shoulder = Math.min(1, Math.max(0, (Math.abs(offset) - halfWidth) / 22));
      const ridge = 3.4 + 2.8 * Math.sin(distance * 0.083 + offset * 0.13);
      positions.push(x, y + shoulder * ridge, z);
      if (row === rows - 1 || col === columns - 1) continue;
      const here = row * columns + col;
      const next = here + columns;
      indices.push(next, here, here + 1, next, here + 1, next + 1);
    }
  }
  const geometry = new kit.BufferGeometry();
  geometry.setAttribute("position", new kit.Float32BufferAttribute(positions, 3));
  const level = new kit.Float32BufferAttribute(new Float32Array(rows * columns), 1);
  geometry.setAttribute("terrainUp", new kit.Float32BufferAttribute(new Float32Array(rows * columns).fill(1), 1));
  geometry.setAttribute("terrainRidge", level);
  geometry.setAttribute("terrainGrove", level);
  geometry.setAttribute("uv", new kit.Float32BufferAttribute(new Float32Array(rows * columns * 2), 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function courseScenery(kit: GameKit, course: SnowboardCourse, atlas: Atlas, models: readonly Object3D[]) {
  const geometries = new Map(courseModels.map((name, index) => {
    const geometry = modelGeometry(kit, models[index]);
    return [name, name === "tree_pine" ? snowPine(geometry, atlas) : geometry] as const;
  }));
  const { goldenHour } = kit;
  const swatch = goldenHour.sky.bands[0];
  const props = kit.createWorldMaterial(atlas, { swatch, shadowTint: goldenHour.shadowTint });
  // The island's biome shader uses the same snow everywhere on this high mountain strip.
  const snow = kit.createWorldMaterial(atlas, { swatch, shadowTint: goldenHour.shadowTint,
    terrain: { southness: [1, 2], peak: [0, 0], snowLine: -120 } });

  function prop(name: typeof courseModels[number], point: { x: number; y: number; z: number }, grade = 0) {
    const mesh = new kit.Mesh(geometries.get(name), props);
    // Fit the base to the grade while preserving the model's downhill distances.
    mesh.matrixWorld.set(1, 0, 0, point.x, 0, 1, -grade, point.y, 0, 0, 1, point.z, 0, 0, 0, 1);
    return mesh;
  }

  function makeChunk(index: number) {
    const start = index * chunkLength;
    const end = start + chunkLength;
    const ground = new kit.Mesh(snowGeometry(kit, course, start), snow);
    ground.receiveShadow = true;
    const parts: Mesh[] = [];
    for (const feature of course.features) {
      if (feature.distance >= end) break;
      if (feature.distance < start || feature.variant === "pickup") continue;
      const grade = feature.kind === "pine" || feature.kind === "rock" ? 0 : propGrade(course, feature);
      parts.push(prop(feature.variant, feature, grade));
    }
    if (start === course.length) {
      const finish = sampleCourse(course, course.length);
      parts.push(prop("finish_arch", finish, propGrade(course, { distance: course.length, x: finish.x })));
    }
    if (!parts.length) return [ground];
    const scenery = new kit.Mesh(kit.mergeModelGeometry(parts), props);
    scenery.castShadow = scenery.receiveShadow = true;
    return [ground, scenery];
  }

  const active = new Map<number, Mesh<BufferGeometry, Material>[]>();
  let first = Infinity;
  let last = -Infinity;
  function remove(meshes: readonly Mesh[]) {
    for (const mesh of meshes) {
      mesh.removeFromParent();
      mesh.geometry.dispose();
    }
  }
  return {
    update(root: Group, distance: number, quality: QualityTier) {
      const index = Math.floor(distance / chunkLength);
      const from = index - 1;
      const to = index + ahead[quality];
      if (from === first && to === last) return;
      first = from;
      last = to;
      for (const [key, meshes] of active) {
        if (key >= from && key <= to) continue;
        remove(meshes);
        active.delete(key);
      }
      for (let key = from; key <= to; key++) {
        if (active.has(key)) continue;
        const meshes = makeChunk(key);
        root.add(...meshes);
        active.set(key, meshes);
      }
    },
    dispose() {
      active.forEach(remove);
      active.clear();
      first = Infinity;
      last = -Infinity;
      geometries.forEach((geometry) => geometry.dispose());
      snow.dispose();
      props.dispose();
    },
  };
}
