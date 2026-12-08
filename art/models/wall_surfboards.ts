import { box, interact, merge, model, uprightBoard, type BoardArt } from "../lib/mw";

const texel = 1 / 16;
const near = (x: number, y: number, [px, py]: readonly [number, number]) =>
  Math.abs(x - px) < texel / 2 && Math.abs(y - py) < texel / 2;

// A framed sunset across the long board's wide point: pink sky, a low sun and its trail on the sea.
const horizon = 1.2;
const sunset: BoardArt = ({ x, y }) => {
  if (y < 0.88 || y > 1.67) return undefined;
  if (y < 0.94 || y > 1.61) return "roof_2";
  if (y > horizon) {
    if (x * x + (y - horizon) ** 2 < 0.21 ** 2) return "mustard_3";
    return y > 1.42 ? "cloud_0" : "cloud_1";
  }
  const row = Math.floor((horizon - y) / texel);
  const column = Math.floor(x / texel);
  if (row % 2 === 0 && Math.abs(x) < 0.13 - row * 0.015) return "mustard_2";
  if (row % 2 === 1 && (column + row) % 3 === 0) return "water_3";
  return row > 3 ? "water_1" : "water_2";
};

// Hot-rod flames rising from the shortboard's tail in three tongues.
const tongues = [[-0.16, 0.2], [0, 0.34], [0.16, 0.2]] as const;
const flames: BoardArt = ({ x, y }) => {
  const edge = 0.36 + Math.max(0, ...tongues.map(([at, height]) => height * (1 - Math.abs(x - at) / 0.1)));
  const depth = edge - y;
  if (depth < 0 || y < 0.03) return undefined;
  return depth < 0.08 ? "mustard_3" : depth < 0.2 ? "mustard_2" : "roof_2";
};

// A snow-capped peak under two stars, above the snowboard's upper binding.
const peak = [0.02, 1.72] as const;
const stars = [[-0.14, 1.66], [0.14, 1.6]] as const;
const mountain: BoardArt = ({ x, y }) => {
  if (stars.some((star) => near(x, y, star))) return "foam_3";
  if (y < 1.4 || Math.abs(x - peak[0]) > (peak[1] - y) * 0.8) return undefined;
  if (y > 1.58) return "snow_3";
  return x < peak[0] ? "snow_1" : "snow_0";
};

export function build() {
  const root = model("wall_surfboards");
  for (const { style, x, length, art } of [
    { style: "midlength", x: -0.66, length: 2.44, art: sunset },
    { style: "shortboard", x: 0, length: 1.86, art: flames },
  ] as const) {
    uprightBoard(root, style, { style, length, art, at: [x, 0, 0.075] });
    for (const [index, level] of [0.32, 0.67].entries()) {
      box(root, `${style}_peg_${index}`, {
        at: [x + (index === 0 ? 0.21 : -0.21), length * level, 0.035], size: [0.15, 0.14, 0.13], color: "wood_3",
      });
    }
  }
  const snowboard = { x: 0.61, lift: 0.18, length: 1.82 };
  uprightBoard(root, "snowboard", {
    style: "snowboard", length: snowboard.length, art: mountain, at: [snowboard.x, snowboard.lift, 0.065],
  });
  for (const [index, level] of [0.31, 0.63].entries()) {
    const y = snowboard.lift + snowboard.length * level;
    box(root, `binding_${index}`, { at: [snowboard.x, y, 0.16], size: [0.29, 0.19, 0.13], color: "metal_0" });
    box(root, `strap_${index}`, { at: [snowboard.x, y + 0.036, 0.225], size: [0.21, 0.12, 0.082], color: "metal_2" });
  }
  merge(root, "mounted_boards", root.children);
  interact(root, "wall_surfboards", { at: [0, 0.81, 0.43], radius: 1.2 });
  return root;
}
