import { box, colliderBox, merge, mesh, model, paint, tile, type ModelNode, type Params } from "../lib/mw";

type Point = readonly [number, number, number];
type DeckPoint = { z: number; height: number };

function beam(
  root: ModelNode, name: string, x: number, width: number, spans: readonly DeckPoint[],
  bottom: (height: number) => number, top: (height: number) => number,
  color: Parameters<typeof mesh>[2]["color"],
) {
  const left = x - width / 2;
  const right = x + width / 2;
  const positions: Point[] = [];
  const faces: Point[] = [[0, 3, 2], [0, 2, 1]];
  for (const [index, { z, height }] of spans.entries()) {
    positions.push([left, bottom(height), z], [right, bottom(height), z], [right, top(height), z], [left, top(height), z]);
    if (index === 0) continue;
    for (let side = 0; side < 4; side++) {
      const a = (index - 1) * 4 + side;
      const b = (index - 1) * 4 + (side + 1) % 4;
      faces.push([a, b, b + 4], [a, b + 4, a + 4]);
    }
  }
  const end = positions.length - 4;
  faces.push([end, end + 1, end + 2], [end, end + 2, end + 3]);
  return mesh(root, name, { positions, faces, color });
}

export function build(params: Params) {
  const get = (name: string) => {
    const value = params[name];
    if (value === undefined) throw new Error(`Bridge model needs ${name}`);
    return value;
  };
  const halfSpan = get("halfSpan");
  const halfWidth = get("halfWidth");
  const thickness = get("deckThickness");
  const stringerDepth = get("stringerDepth");
  const railOffset = get("railOffset");
  const railWidth = get("railWidth");
  const railTop = get("railTop");
  const count = get("deckPoints");
  const length = 2 * halfSpan / (count - 1);
  const spans = Array.from({ length: count }, (_, index) => ({
    z: index * length - halfSpan, height: get(`height${index}`),
  }));
  const deckHeight = (z: number) => {
    const index = Math.min(count - 2, Math.floor((z + halfSpan) / length));
    const start = spans[index];
    return start.height + (spans[index + 1].height - start.height) * (z - start.z) / length;
  };

  const root = model("bridge");
  const upward = ({ normal }: { normal: Point }) => normal[1] > 0.5;
  const deck = beam(root, "deck", 0, 2 * halfWidth, spans, (y) => y - thickness, (y) => y, "wood_2");
  tile(deck, "planks", ({ normal }) => Math.abs(normal[1]) > 0.5);

  for (const [index, side] of [-1, 1].entries()) {
    const x = side * railOffset;
    const stringer = beam(root, `stringer_${index}`, x, railWidth, spans,
      (y) => y - thickness - stringerDepth, (y) => y - thickness + 0.015, "log_2");
    paint(stringer, "wood_1", ({ normal }) => Math.abs(normal[0]) > 0.5);
    beam(root, `lower_rail_${index}`, x, 0.19, spans, (y) => y + 0.43, (y) => y + 0.61, "wood_1");
    const handrail = beam(root, `handrail_${index}`, x, 0.22, spans, (y) => y + 0.91, (y) => y + 1.12, "wood_2");
    paint(handrail, "wood_3", upward);

    for (const [postIndex, point] of spans.entries()) {
      const z = Math.max(-halfSpan + 0.17, Math.min(halfSpan - 0.17, point.z));
      const post = box(root, `post_${index}_${postIndex}`, {
        at: [x, deckHeight(z) - 0.16, z], size: [railWidth, railTop + 0.16, 0.29], color: "wood_2",
      });
      paint(post, "wood_3", upward);
    }

    const center = side * get("footingOffset");
    const halfLength = get("footingHalfLength");
    const footing = [center - halfLength, center + halfLength].map((z) => ({ z, height: deckHeight(z) }));
    const masonry = beam(root, `abutment_${index}`, 0, 2 * halfWidth, footing, () => 0, (y) => y - thickness + 0.015, "rock_2");
    tile(masonry, "cobbles", ({ normal }) => Math.abs(normal[1]) < 0.5);
  }

  merge(root, "bridge_timbers_and_abutments", root.children);
  for (const side of [-1, 1]) {
    colliderBox(root, { at: [side * railOffset, 0, 0], size: [railWidth, 2 * halfSpan] });
  }
  return root;
}
