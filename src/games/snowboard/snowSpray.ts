import type { GameKit } from "../../world/gameKit";
import type { Atlas } from "../../world/materials/atlas";
import { createSpray } from "../core/spray";

type Point = { x: number; y: number; z: number };

/** Carve trails behind the tail and landing puffs, with lilac undersides and warm tops (8.8). */
export function createSnowSpray(kit: GameKit, atlas: Atlas) {
  const spray = createSpray(kit, atlas, ["snow_1", "snow_2", "snow_3"], 16);
  let parity = 0;
  return {
    mesh: spray.mesh,
    clear: spray.clear,
    dispose: spray.dispose,
    update(delta: number, board: Point, turn: number, edge: number, spread: number, landed: boolean) {
      const stepped = spray.tick(delta);
      const tailX = board.x - Math.sin(turn) * 0.6;
      const tailZ = board.z + Math.cos(turn) * 0.6;
      const drift = (side: number) => [side * 0.7, 0.43, 0.25] as const;
      if (stepped && edge > 0.28) {
        parity = 1 - parity;
        const side = spread || (parity ? -1 : 1);
        spray.emit({ x: tailX + side * 0.22, y: board.y + 0.21, z: tailZ, drift: drift(side * edge) });
      }
      if (landed) {
        for (const side of [-1, 1]) {
          spray.emit({ x: board.x + side * 0.36, y: board.y + 0.21, z: board.z, drift: drift(side * 1.4) });
          spray.emit({ x: tailX + side * 0.48, y: board.y + 0.31, z: tailZ, drift: drift(side * 2) });
        }
      }
      spray.draw();
    },
  };
}
