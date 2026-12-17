import type { GameKit } from "../../world/gameKit";
import type { Atlas } from "../../world/materials/atlas";
import { sprayFragment, sprayVertex } from "./spray.glsl";

/** A puff's start and how far it travels in metres over its life. */
export type PuffSeed = { x: number; y: number; z: number; drift: readonly [x: number, y: number, z: number] };
type Puff = PuffSeed & { frame: number };

export const sprayFps = 12;
const lifespan = 7;

/**
 * One bounded batch of stepped 12 × 8 texel puffs, shaded underside to top by three palette swatches.
 * Puffs drift and erode in whole texels at 12 fps; the batch is one draw.
 */
export function createSpray(kit: GameKit, atlas: Atlas, shades: readonly [string, string, string], capacity: number) {
  const geometry = new kit.BufferGeometry();
  const centers = new kit.Float32BufferAttribute(new Float32Array(capacity * 4 * 3), 3);
  const ages = new kit.Float32BufferAttribute(new Float32Array(capacity * 4), 1);
  geometry.setAttribute("position", centers);
  geometry.setAttribute("age", ages);
  geometry.setAttribute("uv", new kit.Float32BufferAttribute(
    Array.from({ length: capacity }, () => [0, 0, 1, 0, 0, 1, 1, 1]).flat(), 2,
  ));
  geometry.setIndex(Array.from({ length: capacity }, (_, slot) => {
    const vertex = slot * 4;
    return [vertex, vertex + 1, vertex + 2, vertex + 2, vertex + 1, vertex + 3];
  }).flat());

  const swatches = shades.map((name) => {
    const scale = atlas.cellSize / atlas.atlasSize;
    return atlas.cells[name].map((cell) => (cell + 0.5) * scale);
  });
  const material = new kit.ShaderMaterial({
    glslVersion: "300 es", vertexShader: sprayVertex, fragmentShader: sprayFragment,
    toneMapped: false, uniforms: { atlas: { value: atlas.texture }, swatches: { value: swatches.flat() } },
  });
  const mesh = new kit.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.renderOrder = 1;

  let time = 0;
  let frame = -1;
  let changed = false;
  let puffs: Puff[] = [];

  return {
    mesh,
    /** Advances the clock and returns true when a new 12 fps step begins. */
    tick(delta: number) {
      time += delta;
      const next = Math.floor(time * sprayFps);
      if (next === frame) return false;
      frame = next;
      changed = true;
      return true;
    },
    emit(seed: PuffSeed) {
      puffs.push({ ...seed, frame });
      changed = true;
    },
    /** Drops spent puffs and writes the buffers, only when a step or a new puff changed them. */
    draw() {
      if (!changed) return;
      changed = false;
      puffs = puffs.filter((puff) => frame - puff.frame < lifespan).slice(-capacity);
      for (const [slot, puff] of puffs.entries()) {
        const age = (frame - puff.frame) / lifespan;
        const [dx, dy, dz] = puff.drift;
        for (let corner = 0; corner < 4; corner++) {
          const index = slot * 4 + corner;
          centers.setXYZ(index, puff.x + dx * age, puff.y + dy * age, puff.z + dz * age);
          ages.setX(index, age);
        }
      }
      centers.needsUpdate = ages.needsUpdate = true;
      geometry.setDrawRange(0, puffs.length * 6);
      mesh.visible = puffs.length > 0;
    },
    clear() {
      puffs.length = 0;
      mesh.visible = false;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
