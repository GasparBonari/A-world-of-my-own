import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { PNG } from "pngjs";
import palette from "../art/palette/palette.json";

const CELL_SIZE = 16;
const ATLAS_SIZE = 256;
const EMISSIVE_ROW = 7;
const FIRST_TILE_ROW = EMISSIVE_ROW + 1;
const SHADES_PER_RAMP = 4;
const CELLS_PER_ROW = ATLAS_SIZE / CELL_SIZE;
const RAMPS_PER_ROW = CELLS_PER_ROW / SHADES_PER_RAMP;
const RGBA_BYTES = 4;
const TILE_ROW_BYTES = CELL_SIZE * RGBA_BYTES;
const TILE_BYTES = CELL_SIZE * TILE_ROW_BYTES;
const TILE_EXTENSION = /\.(tile\.txt|png)$/;

type Cell = [column: number, row: number];
type Swatches = ReadonlyMap<string, Buffer>;

const linearSamples = Array.from({ length: 256 }, (_, sample) => {
  const srgb = sample / 255;
  return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
});

function averageTile(pixels: Buffer): [number, number, number] {
  const totals: [number, number, number] = [0, 0, 0];
  for (let offset = 0; offset < pixels.length; offset += RGBA_BYTES) {
    totals[0] += linearSamples[pixels[offset]];
    totals[1] += linearSamples[pixels[offset + 1]];
    totals[2] += linearSamples[pixels[offset + 2]];
  }
  const count = CELL_SIZE * CELL_SIZE;
  return [totals[0] / count, totals[1] / count, totals[2] / count];
}

function readTextTile(source: string, swatches: Swatches): Buffer {
  const lines = source.split(/\r?\n/);
  const rows = lines.slice(0, CELL_SIZE);
  if (rows.length !== CELL_SIZE || rows.some((row) => row.length !== CELL_SIZE)) {
    throw new Error("expected 16 rows of 16 tile characters before the legend");
  }

  const legend = new Map<string, Buffer>();
  for (const line of lines.slice(CELL_SIZE)) {
    if (!line.trim()) continue;
    const entry = /^([^=\s])\s*=\s*(\S+)$/.exec(line.trim());
    if (!entry) throw new Error(`expected a character=swatch legend entry, got "${line}"`);
    const [, symbol, name] = entry;
    if (legend.has(symbol)) throw new Error(`duplicate legend symbol "${symbol}"`);
    const rgba = swatches.get(name);
    if (!rgba) throw new Error(`unknown palette swatch "${name}"`);
    legend.set(symbol, rgba);
  }

  const pixels = Buffer.alloc(TILE_BYTES);
  for (const [y, row] of rows.entries()) {
    for (let x = 0; x < row.length; x++) {
      const rgba = legend.get(row[x]);
      if (!rgba) throw new Error(`missing legend symbol "${row[x]}" at pixel (${x}, ${y})`);
      rgba.copy(pixels, y * TILE_ROW_BYTES + x * RGBA_BYTES);
    }
  }
  return pixels;
}

function readPngTile(source: Buffer, palettePixels: ReadonlySet<number>): Buffer {
  // Keep the original samples so 16-bit values cannot round into a swatch.
  const image = PNG.sync.read(source, { skipRescale: true });
  if (image.width !== CELL_SIZE || image.height !== CELL_SIZE) {
    throw new Error(`expected a 16×16 PNG, got ${image.width}×${image.height}`);
  }
  // Indexed PNGs already contain 8-bit channels after decoding.
  const maxSample = image.depth < 8 && image.color ? 255 : 2 ** image.depth - 1;
  const pixels = Buffer.alloc(TILE_BYTES);
  for (let offset = 0; offset < pixels.length; offset += RGBA_BYTES) {
    const samples = [
      image.data[offset],
      image.data[offset + 1],
      image.data[offset + 2],
      image.data[offset + 3],
    ].map((sample) => (sample * 255) / maxSample);
    const pixel = offset / RGBA_BYTES;
    const location = `pixel (${pixel % CELL_SIZE}, ${Math.floor(pixel / CELL_SIZE)})`;
    if (!samples.every(Number.isInteger)) {
      throw new Error(`${location} is not an exact palette colour`);
    }
    pixels.set(samples, offset);
    if (!palettePixels.has(pixels.readUInt32BE(offset))) {
      const rgba = pixels.toString("hex", offset, offset + RGBA_BYTES);
      throw new Error(`${location} has colour #${rgba} outside the opaque palette`);
    }
  }
  return pixels;
}

export function buildAtlas(
  ramps: Readonly<Record<string, readonly string[]>>,
  tileSources: Readonly<Record<string, Buffer>>,
) {
  const atlas = new PNG({ width: ATLAS_SIZE, height: ATLAS_SIZE, fill: true });
  const cells: Record<string, Cell> = {};
  const averages: Record<string, ReturnType<typeof averageTile>> = {};
  const swatches = new Map<string, Buffer>();

  function writeCell(name: string, cell: Cell, pixels: Buffer) {
    const [column, row] = cell;
    cells[name] = cell;
    for (let y = 0; y < CELL_SIZE; y++) {
      const atlasOffset = ((row * CELL_SIZE + y) * ATLAS_SIZE + column * CELL_SIZE) * RGBA_BYTES;
      const tileOffset = y * TILE_ROW_BYTES;
      pixels.copy(atlas.data, atlasOffset, tileOffset, tileOffset + TILE_ROW_BYTES);
    }
  }

  if (!Object.hasOwn(ramps, "emissive")) throw new Error('missing "emissive" palette ramp');

  let rampIndex = 0;
  for (const [ramp, shades] of Object.entries(ramps)) {
    if (shades.length === 0 || shades.length > SHADES_PER_RAMP) {
      throw new Error(`palette ramp "${ramp}" must have 1–${SHADES_PER_RAMP} shades`);
    }

    const emissive = ramp === "emissive";
    const row = emissive ? EMISSIVE_ROW : Math.floor(rampIndex / RAMPS_PER_ROW);
    const firstColumn = emissive ? 0 : (rampIndex % RAMPS_PER_ROW) * SHADES_PER_RAMP;
    if (!emissive && row >= EMISSIVE_ROW) throw new Error("palette swatch rows are full");

    for (const [shade, hex] of shades.entries()) {
      const name = `${ramp}_${shade}`;
      if (!/^#[a-f\d]{6}$/i.test(hex)) throw new Error(`invalid hex colour for "${name}"`);
      const rgba = Buffer.from(`${hex.slice(1)}ff`, "hex");
      swatches.set(name, rgba);
      writeCell(name, [firstColumn + shade, row], Buffer.alloc(TILE_BYTES, rgba));
    }
    if (!emissive) rampIndex++;
  }

  const palettePixels = new Set(Array.from(swatches.values(), (rgba) => rgba.readUInt32BE(0)));
  const filenames = Object.keys(tileSources).sort();
  if (filenames.length > (CELLS_PER_ROW - FIRST_TILE_ROW) * CELLS_PER_ROW) {
    throw new Error("atlas tile rows are full");
  }

  for (const [index, filename] of filenames.entries()) {
    try {
      const tile = /^([a-z][a-z0-9_]*)\.(tile\.txt|png)$/.exec(filename);
      if (!tile) throw new Error("expected a snake_case name with a .tile.txt or .png extension");
      const [, name, extension] = tile;
      const cellName = `tile_${name}`;
      if (Object.hasOwn(cells, cellName)) throw new Error(`duplicate atlas cell "${cellName}"`);
      const source = tileSources[filename];
      const pixels = extension === "png"
        ? readPngTile(source, palettePixels)
        : readTextTile(source.toString("utf8"), swatches);
      writeCell(cellName, [index % CELLS_PER_ROW, FIRST_TILE_ROW + Math.floor(index / CELLS_PER_ROW)], pixels);
      averages[cellName] = averageTile(pixels);
    } catch (error) {
      throw new Error(`${filename}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  return {
    metadata: { cellSize: CELL_SIZE, atlasSize: ATLAS_SIZE, cells, emissiveRow: EMISSIVE_ROW, averages },
    png: PNG.sync.write(atlas),
  };
}

function writeSwatchNames() {
  const file = new URL("../art/lib/mw/swatches.ts", import.meta.url);
  const lines = Object.entries(palette).map(([ramp, colours]) =>
    `  ${colours.map((_, shade) => JSON.stringify(`${ramp}_${shade}`)).join(", ")},`,
  );
  const source = [
    "// Generated from art/palette/palette.json by npm run palette.",
    "export const swatches = [",
    ...lines,
    "] as const;",
    "",
    "export type Swatch = (typeof swatches)[number];",
    "",
  ].join("\n");
  if (!existsSync(file) || readFileSync(file, "utf8") !== source) writeFileSync(file, source);
}

function main() {
  const tileDirectory = fileURLToPath(new URL("../art/palette/tiles/", import.meta.url));
  const tiles = Object.fromEntries(
    readdirSync(tileDirectory)
      .filter((name) => TILE_EXTENSION.test(name))
      .map((name) => [name, readFileSync(join(tileDirectory, name))]),
  );
  const { metadata, png } = buildAtlas(palette, tiles);
  const outDirectory = fileURLToPath(new URL("../public/assets/gen/", import.meta.url));
  mkdirSync(outDirectory, { recursive: true });
  writeFileSync(join(outDirectory, "atlas.png"), png);
  writeFileSync(join(outDirectory, "atlas.json"), JSON.stringify(metadata, null, 2) + "\n");
  writeSwatchNames();
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
