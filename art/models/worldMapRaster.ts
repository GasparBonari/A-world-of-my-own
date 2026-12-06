// Rasterises the Travel country map (public/content/travel/world.svg) onto the cabin world map's cell grid.
// The SVG is equirectangular at one unit per degree: x = longitude + 180, y = 90 - latitude.

type Point = readonly [number, number];
type Ring = readonly Point[];

export type CountryShapes = {
  /** Outline rings per ISO code, filled with the even-odd rule. */
  rings: ReadonlyMap<string, readonly Ring[]>;
  /** Countries too small for an outline, as a single map position. */
  dots: ReadonlyMap<string, Point>;
};

export type MapGrid = { columns: number; rows: number; cellDegrees: number; north: number };

function parsePath(d: string): Ring[] {
  const rings: Ring[] = [];
  const tokens = d.match(/[MlZ]|-?(?:\d+\.?\d*|\.\d+)/g) ?? [];
  let ring: Point[] = [];
  let relative = false;
  let pending: number[] = [];
  for (const token of tokens) {
    if (token === "M") {
      relative = false;
      ring = [];
    } else if (token === "l") {
      relative = true;
    } else if (token === "Z") {
      if (ring.length > 2) rings.push(ring);
      ring = [];
    } else {
      pending.push(Number(token));
      if (pending.length < 2) continue;
      const [x, y] = pending;
      pending = [];
      const last = ring.at(-1);
      ring.push(relative && last ? [last[0] + x, last[1] + y] : [x, y]);
    }
  }
  return rings;
}

export function parseCountryMap(svg: string): CountryShapes {
  const rings = new Map<string, Ring[]>();
  const dots = new Map<string, Point>();
  for (const [, id, d] of svg.matchAll(/<path id="([A-Z]{2})" d="([^"]+)"/g)) rings.set(id, parsePath(d));
  for (const [, id, cx, cy] of svg.matchAll(/<circle id="([A-Z]{2})" cx="([-\d.]+)" cy="([-\d.]+)"/g)) {
    dots.set(id, [Number(cx), Number(cy)]);
  }
  return { rings, dots };
}

function contains(rings: readonly Ring[], [x, y]: Point) {
  let inside = false;
  for (const ring of rings) {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i];
      const [xj, yj] = ring[j];
      if ((yi > y) !== (yj > y) && x < xi + (xj - xi) * (y - yi) / (yj - yi)) inside = !inside;
    }
  }
  return inside;
}

function bounds(rings: readonly Ring[]) {
  const xs = rings.flatMap((ring) => ring.map(([x]) => x));
  const ys = rings.flatMap((ring) => ring.map(([, y]) => y));
  return { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) };
}

/** Where a country sits on the map: the centre of its largest outline, or its dot. */
function anchor(shapes: CountryShapes, code: string): Point | undefined {
  const dot = shapes.dots.get(code);
  if (dot) return dot;
  const rings = shapes.rings.get(code);
  if (!rings?.length) return undefined;
  const largest = rings.map((ring) => ({ ring, box: bounds([ring]) }))
    .sort((a, b) => (b.box.maxX - b.box.minX) * (b.box.maxY - b.box.minY) - (a.box.maxX - a.box.minX) * (a.box.maxY - a.box.minY))[0];
  return [(largest.box.minX + largest.box.maxX) / 2, (largest.box.minY + largest.box.maxY) / 2];
}

/**
 * The country drawn in each cell, row-major from the north-west, or null for sea. A cell takes the country under
 * most of its 3 × 3 samples once at least three samples fall on land. A visited country too small to win a cell
 * still claims the cell at its position, so every visit shows.
 */
export function rasterizeCountries(shapes: CountryShapes, visited: ReadonlySet<string>, grid: MapGrid) {
  const { columns, rows, cellDegrees, north } = grid;
  const countries = [...shapes.rings].map(([code, rings]) => ({ code, rings, box: bounds(rings) }));
  const cells: (string | null)[] = [];
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const votes = new Map<string, number>();
      for (let sy = 0; sy < 3; sy++) {
        for (let sx = 0; sx < 3; sx++) {
          const x = (column + (sx + 0.5) / 3) * cellDegrees;
          const y = 90 - north + (row + (sy + 0.5) / 3) * cellDegrees;
          const hit = countries.find(({ rings, box }) =>
            x >= box.minX && x <= box.maxX && y >= box.minY && y <= box.maxY && contains(rings, [x, y]));
          if (hit) votes.set(hit.code, (votes.get(hit.code) ?? 0) + 1);
        }
      }
      const land = [...votes.values()].reduce((sum, count) => sum + count, 0);
      const [winner] = [...votes].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0] ?? [];
      cells.push(land >= 3 && winner ? winner : null);
    }
  }
  for (const code of [...visited].sort()) {
    if (cells.includes(code)) continue;
    const at = anchor(shapes, code);
    if (!at) continue;
    const column = Math.floor(at[0] / cellDegrees);
    const row = Math.floor((at[1] - (90 - north)) / cellDegrees);
    if (column >= 0 && column < columns && row >= 0 && row < rows) cells[row * columns + column] = code;
  }
  return cells;
}
