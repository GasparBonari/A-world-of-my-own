import { readFileSync } from "node:fs";
import { join } from "node:path";
import { visitedCountries } from "../../src/content/travel";
import { box, extrude, group, interact, merge, mesh, model, type Params } from "../lib/mw";
import { parseCountryMap, rasterizeCountries } from "./worldMapRaster";

// 7.5° cells from 82.5° N to 60° S: the inhabited world without Antarctica, at 1/32 m per cell.
const grid = { columns: 48, rows: 19, cellDegrees: 7.5, north: 82.5 };
const cell = 1 / 32;

function worldMap() {
  const root = model("world_map");
  const width = grid.columns * cell;
  const height = grid.rows * cell;
  const oceanHeight = height + 0.08;
  box(root, "wooden_frame", { size: [width + 0.3, oceanHeight + 0.24, 0.15], color: "wood_3" });
  box(root, "paper_edge", { at: [0, 0.06, 0.078], size: [width + 0.16, oceanHeight + 0.12, 0.035], color: "paper_2" });
  box(root, "oceans", { at: [0, 0.12, 0.102], size: [width + 0.06, oceanHeight, 0.025], color: "water_2" });

  // Land in runs of same-coloured cells along each row, standing just proud of the ocean.
  const shapes = parseCountryMap(readFileSync(join(process.cwd(), "public/content/travel/world.svg"), "utf8"));
  const visited = new Set(visitedCountries);
  const cells = rasterizeCountries(shapes, visited, grid);
  const swatch = (code: string | null) =>
    code === null ? null : visited.has(code) ? "roof_2" : code === "GL" ? "paper_3" : "sand_2";
  const left = -width / 2;
  const top = 0.12 + (oceanHeight + height) / 2;
  const z = 0.102 + 0.025 / 2 + 0.012;
  for (let row = 0; row < grid.rows; row++) {
    for (let column = 0; column < grid.columns;) {
      const color = swatch(cells[row * grid.columns + column]);
      let end = column + 1;
      while (end < grid.columns && swatch(cells[row * grid.columns + end]) === color) end++;
      if (color) {
        const [x0, x1] = [left + column * cell, left + end * cell];
        const [y0, y1] = [top - (row + 1) * cell, top - row * cell];
        mesh(root, `land_${row}_${column}`, {
          positions: [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], faces: [[0, 1, 2], [0, 2, 3]], color,
        });
      }
      column = end;
    }
  }
  merge(root, "painted_world_map", root.children);
  interact(root, "world_map", { at: [0.28, 0.14, 0.52], radius: 1.2 });
  return root;
}

function photoFrames() {
  const root = model("photo_frames");
  for (const [index, x] of [-0.29, 0.29].entries()) {
    const frame = group(root, `frame_${index}`, { at: [x, index * 0.11, 0], rotY: index ? -6 : 8 });
    const rim = box(frame, `rim_${index}`, { size: [0.5, 0.56, 0.125], color: index ? "wood_3" : "wood_1" });
    const mount = box(frame, `mount_${index}`, { at: [0, 0.053, 0.066], size: [0.412, 0.45, 0.035], color: "paper_3" });
    const picture = box(frame, `sky_${index}`, { at: [0, 0.15, 0.088], size: [0.324, 0.288, 0.025], color: index ? "sky_2" : "cloth_2" });
    const landscape = extrude(frame, `landscape_${index}`, {
      at: [0, 0, 0.1],
      polygon: index ? [[-0.162, 0.15], [-0.162, 0.255], [-0.049, 0.271], [0.022, 0.333], [0.162, 0.269], [0.162, 0.15]]
        : [[-0.162, 0.15], [-0.162, 0.225], [-0.027, 0.393], [0.066, 0.258], [0.106, 0.3], [0.162, 0.239], [0.162, 0.15]],
      height: 0.018, color: index ? "water_2" : "snow_2",
    });
    for (const { vertices } of landscape.faces) {
      for (const vertex of vertices) vertex.set(vertex.x, vertex.z, -vertex.y + 0.018);
    }
    merge(frame, `landscape_photo_${index}`, [rim, mount, picture, landscape]);
  }
  interact(root, "photo_frames", { at: [0, 0.27, 0.48], radius: 1.2 });
  return root;
}

export function build(p: Params) {
  return p.photos ? photoFrames() : worldMap();
}
