// Rasterises the country outlines (art/maps/world.svg) onto the cabin wall map's cell grid.
// The SVG is equirectangular at one unit per degree: x = longitude + 180, y = 90 - latitude.

type Point = readonly [number, number];
type Ring = readonly Point[];

/** Outline rings per ISO code, filled with the even-odd rule. */
export type CountryShapes = ReadonlyMap<string, readonly Ring[]>;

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
  const shapes = new Map<string, Ring[]>();
  for (const [, id, d] of svg.matchAll(/<path id="([A-Z]{2})" d="([^"]+)"/g)) shapes.set(id, parsePath(d));
  return shapes;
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

/** Where a country sits on the map: the centre of its largest outline. */
function anchor(rings: readonly Ring[]): Point {
  const area = ({ minX, maxX, minY, maxY }: ReturnType<typeof bounds>) => (maxX - minX) * (maxY - minY);
  const largest = rings.map((ring) => bounds([ring])).sort((a, b) => area(b) - area(a))[0];
  return [(largest.minX + largest.maxX) / 2, (largest.minY + largest.maxY) / 2];
}

/**
 * The colour of each cell, row-major from the north-west, or null for sea. Samples on a 3 × 3 grid inside the cell
 * vote for their country's colour. A cell is land once three samples are, and takes the colour with the most votes,
 * so neighbouring countries of one colour add up. Each `keep` country whose position falls on a sea cell, such as
 * an island too thin for a cell, colours that cell so it still shows.
 */
export function rasterizeMap<Colour extends string>(
  shapes: CountryShapes, grid: MapGrid, colour: (code: string) => Colour, keep: ReadonlySet<string> = new Set(),
) {
  const samples = 3;
  const { columns, rows, cellDegrees, north } = grid;
  const countries = [...shapes].map(([code, rings]) => ({ colour: colour(code), rings, box: bounds(rings) }));
  const cells: (Colour | null)[] = [];
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const votes = new Map<Colour, number>();
      for (let sy = 0; sy < samples; sy++) {
        for (let sx = 0; sx < samples; sx++) {
          const x = (column + (sx + 0.5) / samples) * cellDegrees;
          const y = 90 - north + (row + (sy + 0.5) / samples) * cellDegrees;
          const hit = countries.find(({ rings, box }) =>
            x >= box.minX && x <= box.maxX && y >= box.minY && y <= box.maxY && contains(rings, [x, y]));
          if (hit) votes.set(hit.colour, (votes.get(hit.colour) ?? 0) + 1);
        }
      }
      const land = [...votes.values()].reduce((sum, count) => sum + count, 0);
      const [winner] = [...votes].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0] ?? [];
      cells.push(land >= 3 && winner ? winner : null);
    }
  }
  for (const code of [...keep].sort()) {
    const rings = shapes.get(code);
    if (!rings?.length) continue;
    const [x, y] = anchor(rings);
    const column = Math.floor(x / cellDegrees);
    const row = Math.floor((y - (90 - north)) / cellDegrees);
    const index = row * columns + column;
    if (column >= 0 && column < columns && row >= 0 && row < rows && cells[index] === null) cells[index] = colour(code);
  }
  return cells;
}
