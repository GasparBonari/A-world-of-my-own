import { PNG } from "pngjs";
import { describe, expect, it } from "vitest";
import palette from "../art/palette/palette.json";
import { buildAtlas } from "./build-palette";

const solidRows = Array<string>(16).fill("aaaaaaaaaaaaaaaa");
const legend = "a=wood_0\nb=wood_1";

function textTile(rows = solidRows, entries = legend) {
  return Buffer.from([...rows, "", entries, ""].join("\r\n"));
}

function pngTile(pixel = "4a2c23ff", width = 16) {
  const image = new PNG({ width, height: 16 });
  image.data.fill(Buffer.from(pixel, "hex"));
  return PNG.sync.write(image);
}

function cellPixel(image: PNG, column: number, row: number, x = 0, y = 0) {
  const offset = ((row * 16 + y) * image.width + column * 16 + x) * 4;
  return image.data.toString("hex", offset, offset + 4);
}

describe("buildAtlas", () => {
  it("allocates swatch blocks, the emissive row and sorted tiles with wrapping", () => {
    const tiles = Object.fromEntries(
      Array.from({ length: 17 }, (_, index) => {
        const name = String(16 - index).padStart(2, "0");
        return [`tile${name}.tile.txt`, textTile()];
      }),
    );
    const { metadata, png } = buildAtlas(palette, tiles);
    const image = PNG.sync.read(png);
    expect(metadata).toMatchObject({ atlasSize: 256, cellSize: 16, emissiveRow: 7 });
    expect([image.width, image.height]).toEqual([256, 256]);
    expect(metadata.cells).toMatchObject({
      wood_0: [0, 0],
      stone_3: [15, 0],
      rock_0: [0, 1],
      outline_0: [8, 4],
      shadow_0: [12, 4],
      sky_0: [0, 5],
      sky_3: [3, 5],
      olive_0: [4, 5],
      olive_3: [7, 5],
      emissive_0: [0, 7],
      emissive_3: [3, 7],
      tile_tile00: [0, 8],
      tile_tile15: [15, 8],
      tile_tile16: [0, 9],
    });
    const swatchCount = Object.values(palette).flat().length;
    expect(Object.keys(metadata.cells)).toHaveLength(swatchCount + Object.keys(tiles).length);
    expect(cellPixel(image, 15, 0, 15, 15)).toBe("b8b2b5ff");
    expect(cellPixel(image, 3, 7)).toBe("fff3c4ff");
    expect(cellPixel(image, 4, 7)).toBe("00000000");
  });

  it("preserves text tile orientation and accepts opaque palette PNGs", () => {
    const rows = [...solidRows];
    rows[0] = "baaaaaaaaaaaaaaa";
    rows[15] = "aaaaaaaaaaaaaaab";
    const { png } = buildAtlas(palette, {
      "first.tile.txt": textTile(rows),
      "second.png": pngTile(),
    });
    const image = PNG.sync.read(png);
    expect(cellPixel(image, 0, 8)).toBe("7a4a32ff");
    expect(cellPixel(image, 0, 8, 15, 0)).toBe("4a2c23ff");
    expect(cellPixel(image, 0, 8, 0, 15)).toBe("4a2c23ff");
    expect(cellPixel(image, 0, 8, 15, 15)).toBe("7a4a32ff");
    expect(cellPixel(image, 1, 8, 15, 15)).toBe("4a2c23ff");
  });

  it("averages detail tile colours in linear light without moving their cells", () => {
    const rows = Array<string>(16).fill("aaaaaaaaBBBBBBBB");
    const { metadata } = buildAtlas({ black: ["#000000"], white: ["#ffffff"], emissive: ["#ffffff"] }, {
      "mixed.tile.txt": textTile(rows, "a=black_0\nB=white_0"),
    });
    expect(metadata.averages).toEqual({ tile_mixed: [0.5, 0.5, 0.5] });
    expect(metadata.cells.tile_mixed).toEqual([0, 8]);
  });

  it.each([
    [textTile(solidRows.slice(1)), /expected 16 rows of 16/],
    [textTile(["aaaa", ...solidRows.slice(1)]), /expected 16 rows of 16/],
    [textTile(solidRows, "a=missing_0"), /unknown palette swatch "missing_0"/],
    [textTile(solidRows, "b=wood_0"), /missing legend symbol "a" at pixel \(0, 0\)/],
    [textTile(solidRows, "a=wood_0\na=wood_1"), /duplicate legend symbol "a"/],
  ])("rejects malformed text tiles", (source, error) => {
    expect(() => buildAtlas(palette, { "bad.tile.txt": source })).toThrow(error);
  });

  it.each(["4b2c23ff", "4a2c237f"])("rejects PNG colour #%s outside the opaque palette", (pixel) => {
    expect(() => buildAtlas(palette, { "bad.png": pngTile(pixel) }))
      .toThrow(`bad.png: pixel (0, 0) has colour #${pixel} outside the opaque palette`);
  });

  it("rejects 16-bit samples that only match the palette after rounding", () => {
    const image = new PNG({ width: 16, height: 16 });
    const samples = new Uint16Array(16 * 16 * 4).fill(65535);
    image.data = Buffer.from(samples.buffer);
    const build = () => buildAtlas(palette, { "white.png": PNG.sync.write(image, { bitDepth: 16 }) });
    expect(() => build()).not.toThrow();
    samples[0]--;
    expect(() => build()).toThrow("white.png: pixel (0, 0) is not an exact palette colour");
  });

  it("rejects PNGs of the wrong dimensions and duplicate tile names", () => {
    expect(() => buildAtlas(palette, { "bad.png": pngTile(undefined, 15) }))
      .toThrow("bad.png: expected a 16×16 PNG, got 15×16");
    expect(() => buildAtlas(palette, { "same.png": pngTile(), "same.tile.txt": textTile() }))
      .toThrow('duplicate atlas cell "tile_same"');
  });

  it("produces identical bytes regardless of tile discovery order", () => {
    const first = textTile();
    const second = pngTile();
    const a = buildAtlas(palette, { "first.tile.txt": first, "second.png": second });
    const b = buildAtlas(palette, { "second.png": second, "first.tile.txt": first });
    expect(a.png.equals(b.png)).toBe(true);
    expect(JSON.stringify(a.metadata)).toBe(JSON.stringify(b.metadata));
  });
});
