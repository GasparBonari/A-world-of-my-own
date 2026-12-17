import { crestAt, crestExtent, emptySurfPoint, surfaceAt, surfWaves, type SurfBreakDef } from "./surfBreak";

/**
 * The surf break's vertex grid inside the ocean mesh (9.1). Each frame `fillSurf` writes four values per vertex
 * from the surf-break model: lift, foam, face and crest. The coarse ocean around it keeps zeros.
 */
export type SurfGrid = {
  x0: number; dx: number; cols: number;
  z0: number; dz: number; rows: number;
  /** Water depth at each vertex, rows along Z. */
  depth: Float32Array;
  /** 0 on the patch's outer metre, where it overlaps the coarse ocean, rising to 1 inside. */
  edge: Float32Array;
};

export const surfStride = 4;
/** The patch's outer ring overlaps the coarse ocean by this much, so their seam never cracks. */
export const surfOverlap = 1;

/** Slow background swell on High, shared with the water vertex shader. */
export const oceanSwells = [
  { amplitude: 0.08, x: 0.13, z: 0.05, speed: 0.55 },
  { amplitude: 0.04, x: -0.04, z: 0.09, speed: 0.39 },
] as const;

const unit = (value: number) => Math.min(1, Math.max(0, value));

export function surfGrid(def: SurfBreakDef, step: readonly [x: number, z: number], seabed: (x: number, z: number) => number): SurfGrid {
  const [x0, x1] = def.area.x;
  const [z0, z1] = def.area.z;
  const cols = Math.round((x1 - x0) / step[0]) + 1;
  const rows = Math.round((z1 - z0) / step[1]) + 1;
  const dx = (x1 - x0) / (cols - 1);
  const dz = (z1 - z0) / (rows - 1);
  const depth = new Float32Array(cols * rows);
  const edge = new Float32Array(cols * rows);
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const x = x0 + col * dx;
      const z = z0 + row * dz;
      depth[row * cols + col] = Math.max(0, -seabed(x, z));
      edge[row * cols + col] = unit((Math.min(x - x0, x1 - x, z - z0, z1 - z) - surfOverlap) / 3);
    }
  }
  return { x0, dx, cols, z0, dz, rows, depth, edge };
}

/** Writes the sea at `time` into `out` (`surfStride` floats per patch vertex). */
export function fillSurf(def: SurfBreakDef, grid: SurfGrid, time: number, seabed: (x: number, z: number) => number, out: Float32Array) {
  const { x0, dx, cols, z0, dz, rows, depth, edge } = grid;
  out.fill(0, 0, cols * rows * surfStride);
  const point = emptySurfPoint();
  for (const wave of surfWaves(def, time)) {
    const crestZ = def.spawn - def.speed * (time - wave.start);
    const first = Math.max(0, Math.ceil((crestZ - crestExtent[0] - z0) / dz));
    const last = Math.min(rows - 1, Math.floor((crestZ + crestExtent[1] - z0) / dz));
    if (first > last) continue;
    for (let col = 0; col < cols; col++) {
      const x = x0 + col * dx;
      const crest = crestAt(def, wave, time, x, Math.max(0, -seabed(x, crestZ)));
      if (crest.height === 0) continue;
      for (let row = first; row <= last; row++) {
        const vertex = row * cols + col;
        const weight = edge[vertex];
        if (weight === 0) continue;
        surfaceAt(def, crest, z0 + row * dz - crest.z, depth[vertex], point);
        const at = vertex * surfStride;
        if (point.lift * weight >= out[at]) {
          out[at] = point.lift * weight;
          out[at + 2] = point.face * weight;
          out[at + 3] = point.crest * weight;
        }
        out[at + 1] = Math.max(out[at + 1], point.foam * weight);
      }
    }
  }
}

/** The rendered surface at the board: interpolate along the same diagonal as `oceanMesh`. */
export function surfPatchHeight(grid: SurfGrid, lifts: Float32Array, x: number, z: number, swellTime?: number) {
  const { x0, dx, cols, z0, dz, rows } = grid;
  const gx = (x - x0) / dx;
  const gz = (z - z0) / dz;
  if (gx < 0 || gx > cols - 1 || gz < 0 || gz > rows - 1) return 0;
  const col = Math.min(cols - 2, Math.floor(gx));
  const row = Math.min(rows - 2, Math.floor(gz));
  const tx = gx - col;
  const tz = gz - row;
  const at = (col: number, row: number) => {
    let height = lifts[(row * cols + col) * surfStride];
    if (swellTime !== undefined) {
      for (const wave of oceanSwells) {
        height += wave.amplitude * Math.sin((x0 + col * dx) * wave.x + (z0 + row * dz) * wave.z - swellTime * wave.speed);
      }
    }
    return height;
  };
  const ne = at(col + 1, row);
  const sw = at(col, row + 1);
  return tx + tz <= 1
    ? at(col, row) * (1 - tx - tz) + ne * tx + sw * tz
    : at(col + 1, row + 1) * (tx + tz - 1) + ne * (1 - tz) + sw * (1 - tx);
}

/**
 * The ocean plane centred on the origin: the surf patch's vertices first, then a coarse grid with `segments` cells
 * per side whose lines also follow the patch's inset edges, minus the cells inside them.
 */
export function oceanMesh(span: number, segments: number, grid: SurfGrid) {
  const { x0, dx, cols, z0, dz, rows } = grid;
  const x1 = x0 + dx * (cols - 1);
  const z1 = z0 + dz * (rows - 1);
  const hole = [x0 + surfOverlap, x1 - surfOverlap, z0 + surfOverlap, z1 - surfOverlap];
  const lines = (min: number, max: number) => [...new Set([
    ...Array.from({ length: segments + 1 }, (_, index) => -span / 2 + index * span / segments), min, max,
  ])].sort((a, b) => a - b);
  const xs = lines(hole[0], hole[1]);
  const zs = lines(hole[2], hole[3]);
  const patchVertices = cols * rows;
  const positions = new Float32Array((patchVertices + xs.length * zs.length) * 3);
  const indices: number[] = [];

  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) positions.set([x0 + col * dx, 0, z0 + row * dz], (row * cols + col) * 3);
  }
  for (const [row, z] of zs.entries()) {
    for (const [col, x] of xs.entries()) positions.set([x, 0, z], (patchVertices + row * xs.length + col) * 3);
  }

  // Counter-clockwise from above, split along the northeast–southwest diagonal like the terrain.
  const quad = (a: number, b: number, c: number, d: number) => indices.push(a, c, b, b, c, d);
  for (let row = 0; row < rows - 1; row++) {
    for (let col = 0; col < cols - 1; col++) {
      const a = row * cols + col;
      quad(a, a + 1, a + cols, a + cols + 1);
    }
  }
  for (let row = 0; row < zs.length - 1; row++) {
    for (let col = 0; col < xs.length - 1; col++) {
      const x = (xs[col] + xs[col + 1]) / 2;
      const z = (zs[row] + zs[row + 1]) / 2;
      if (x > hole[0] && x < hole[1] && z > hole[2] && z < hole[3]) continue;
      const a = patchVertices + row * xs.length + col;
      quad(a, a + 1, a + xs.length, a + xs.length + 1);
    }
  }
  return { positions, indices: Uint32Array.from(indices), patchVertices };
}
