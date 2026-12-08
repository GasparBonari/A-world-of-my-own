import { latticeValue, seaStacks, type HeightField } from "./heightField";
import type { IslandDefinition } from "./islandDef";
import type { ScatterPlacement } from "./scatter";

/** Companion rocks around each stack's crag. */
const companions = 3;

/**
 * Rocks standing on the sea stack shoals: a tall crag on each, drawn from the boulder models with a vertical
 * stretch, and a few low rocks at its foot. They keep rank 0, so every tier shows the same coast.
 */
export function placeSeaStackRocks(
  definition: IslandDefinition, field: Pick<HeightField, "surfaceHeightAt">,
): ScatterPlacement[] {
  const placements: ScatterPlacement[] = [];
  for (const [index, { x, z, radius }] of seaStacks(definition).entries()) {
    const roll = (lane: number) => latticeValue(definition.seed ^ 0x57ac, index, lane) * 0.5 + 0.5;
    // Seat each rock on the shoal, sunk so its base never shows above the water.
    const seat = (rockX: number, rockZ: number, scale: number) => field.surfaceHeightAt(rockX, rockZ) - 0.3 * scale;
    const scale = radius * (0.75 + roll(1) * 0.25);
    placements.push({
      model: roll(2) < 0.6 ? "rock_slab" : "rock",
      x, y: seat(x, z, scale), z, scale,
      stretch: 1.8 + roll(3) * 1.1,
      yaw: roll(4) * Math.PI * 2,
      rank: 0,
    });
    for (let companion = 0; companion < companions; companion++) {
      if (roll(5 + companion * 4) < 0.35) continue;
      const angle = roll(6 + companion * 4) * Math.PI * 2;
      const distance = radius * (0.45 + roll(7 + companion * 4) * 0.35);
      const rockX = x + Math.cos(angle) * distance;
      const rockZ = z + Math.sin(angle) * distance;
      const rockScale = radius * (0.25 + roll(8 + companion * 4) * 0.2);
      placements.push({
        model: companion === 0 ? "rock" : "rock_round",
        x: rockX, y: seat(rockX, rockZ, rockScale), z: rockZ, scale: rockScale,
        ...(companion === 0 && { stretch: 1.3 }),
        yaw: angle,
        rank: 0,
      });
    }
  }
  return placements;
}
