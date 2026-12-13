import type { BufferAttribute, Object3D } from "three";
import { parseNodeName } from "../assets/nodeNames";

/** A `pick_<id>` part's vertices in a merged mesh. */
export type PickRange = { id: string; start: number; end: number };

/** The `pick_<id>` group a mesh belongs to, if any. */
export function pickIdOf(node: Object3D, root: Object3D) {
  for (let current: Object3D | null = node; current && current !== root.parent; current = current.parent) {
    const name = parseNodeName(current.name);
    if (name?.prefix === "pick") return name.id;
  }
  return undefined;
}

/**
 * Lifts carried parts out of a merged mesh by collapsing their vertices to a point, and puts them back (9.3). The
 * changes upload with `flush`, after the frame's other writes to the same attribute, which may clear update ranges.
 */
export function createPickups(position: BufferAttribute, ranges: readonly PickRange[]) {
  const array = position.array as Float32Array;
  const parts = ranges.map(({ id, start, end }) => ({ id, offset: start * 3, rest: array.slice(start * 3, end * 3) }));
  const ids = new Set(parts.map(({ id }) => id));
  const carried = new Set<string>();
  const pending = new Set<string>();

  return {
    /** Takes a part away, or puts it back. */
    set(id: string, away: boolean) {
      if (!ids.has(id) || carried.has(id) === away) return;
      if (away) carried.add(id);
      else carried.delete(id);
      pending.add(id);
    },
    flush() {
      if (!pending.size) return;
      for (const { id, offset, rest } of parts) {
        if (!pending.has(id)) continue;
        if (carried.has(id)) {
          // Zero-area triangles draw nothing, in colour, outline or shadow.
          const point = rest.subarray(0, 3);
          for (let index = offset; index < offset + rest.length; index += 3) array.set(point, index);
        } else array.set(rest, offset);
        position.addUpdateRange(offset, rest.length);
      }
      position.needsUpdate = true;
      pending.clear();
    },
  };
}
