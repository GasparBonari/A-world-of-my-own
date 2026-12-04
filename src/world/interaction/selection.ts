import type { PlayerState } from "../../state/playerStore";

type Reachable = { position: PlayerState["position"]; radius: number };

export function rankNearby<T extends Reachable>({ position, facing }: PlayerState, items: readonly T[]): T[] {
  const forwardX = Math.sin(facing);
  const forwardZ = Math.cos(facing);
  return items.flatMap((item) => {
    const x = item.position.x - position.x;
    const z = item.position.z - position.z;
    const distance = x * x + z * z;
    if (distance > item.radius ** 2) return [];
    return [{ item, distance, behind: x * forwardX + z * forwardZ < 0 }];
  }).sort((a, b) => Number(a.behind) - Number(b.behind) || a.distance - b.distance).map(({ item }) => item);
}
