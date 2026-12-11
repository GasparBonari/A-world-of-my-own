import type { GameKit } from "../../world/gameKit";
import type { Atlas } from "../../world/materials/atlas";
import { snowSprayFragment, snowSprayVertex } from "./snowSpray.glsl";

type Point = { x: number; y: number; z: number };
type Puff = Point & { frame: number; spread: number };

const fps = 12;
const lifespan = 7;
const capacity = 16;

export function createSnowSpray(kit: GameKit, atlas: Atlas) {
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

  const swatches = ["snow_1", "snow_2", "snow_3"].map((name) => {
    const scale = atlas.cellSize / atlas.atlasSize;
    return atlas.cells[name].map((cell) => (cell + 0.5) * scale);
  });
  const material = new kit.ShaderMaterial({
    glslVersion: "300 es", vertexShader: snowSprayVertex, fragmentShader: snowSprayFragment,
    toneMapped: false, uniforms: { atlas: { value: atlas.texture }, swatches: { value: swatches.flat() } },
  });
  const mesh = new kit.Mesh(geometry, material);
  mesh.frustumCulled = false;
  mesh.visible = false;
  mesh.renderOrder = 1;

  let time = 0;
  let lastFrame = -1;
  let puffs: Puff[] = [];

  return {
    mesh,
    update(delta: number, board: Point, turn: number, edge: number, spread: number, landed: boolean) {
      time += delta;
      const frame = Math.floor(time * fps);
      const stepped = frame !== lastFrame;
      if (!stepped && !landed) return;
      lastFrame = frame;
      puffs = puffs.filter((puff) => frame - puff.frame < lifespan);

      const tailX = board.x - Math.sin(turn) * 0.6;
      const tailZ = board.z + Math.cos(turn) * 0.6;
      if (stepped && edge > 0.28) {
        const side = spread || (frame % 2 === 0 ? -1 : 1);
        puffs.push({ x: tailX + side * 0.22, y: board.y + 0.21, z: tailZ, frame, spread: side * edge });
      }
      if (landed) {
        for (const side of [-1, 1]) {
          puffs.push({ x: board.x + side * 0.36, y: board.y + 0.21, z: board.z, frame, spread: side * 1.4 });
          puffs.push({ x: tailX + side * 0.48, y: board.y + 0.31, z: tailZ, frame, spread: side * 2 });
        }
      }

      const active = puffs.slice(-capacity);
      for (const [slot, puff] of active.entries()) {
        const age = (frame - puff.frame) / lifespan;
        for (let corner = 0; corner < 4; corner++) {
          const index = slot * 4 + corner;
          centers.setXYZ(index, puff.x + puff.spread * age * 0.7, puff.y + age * 0.43, puff.z + age * 0.25);
          ages.setX(index, age);
        }
      }
      centers.needsUpdate = ages.needsUpdate = true;
      geometry.setDrawRange(0, active.length * 6);
      mesh.visible = active.length > 0;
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
