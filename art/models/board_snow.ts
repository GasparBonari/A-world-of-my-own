import { box, group, merge, model, paint, uprightBoard, type BoardArt } from "../lib/mw";

const length = 1.56;
const texel = 1 / 16;
const mountain = [
  "ssssss",
  ".ssds.",
  "..ss..",
  "..s...",
];
const wave = [
  "wwww..",
  "..wwww",
  "...ww.",
];

const deckArt: BoardArt = ({ x, y }) => {
  const column = Math.floor(x / texel) + 3;
  const row = Math.floor(y / texel);
  const pixel = mountain[row - 18]?.[column] ?? wave[row - 3]?.[column];
  if (pixel === "s") return "snow_3";
  if (pixel === "d") return "snow_1";
  if (pixel === "w") return "water_3";
};

export function build() {
  const root = model("board_snow");
  const deck = uprightBoard(root, "deck", {
    style: "snowboard", length, color: "metal_0", art: deckArt,
    at: [0, 0.042, length / 2],
  });
  paint(deck, "water_0", ({ normal }) => normal[2] < -0.5);
  // Lay the deck on the snow with the nose facing downhill (−Z).
  deck.rotation.set(-Math.SQRT1_2, 0, 0, Math.SQRT1_2);

  for (const sign of [-1, 1]) {
    const side = sign < 0 ? "l" : "r";
    const binding = group(root, `binding_${side}`, { at: [0.008, 0.078, -sign * 0.247], rotY: sign * 12 });
    box(binding, `footbed_${side}`, { at: [0, 0, 0], size: [0.35, 0.037, 0.232], color: "metal_1" });
    box(binding, `heel_cup_${side}`, { at: [-0.137, 0.032, 0], size: [0.079, 0.17, 0.238], color: "metal_0" });
    box(binding, `toe_strap_${side}`, { at: [0.109, 0.034, 0], size: [0.081, 0.059, 0.24], color: "water_1" });
    box(binding, `ankle_strap_${side}`, { at: [-0.016, 0.056, 0], size: [0.094, 0.078, 0.25], color: "metal_2" });
    merge(binding, `binding_mesh_${side}`, binding.children);
  }
  return root;
}
