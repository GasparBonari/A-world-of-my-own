import { idle } from "./idle";
import { run } from "./run";
import { walk } from "./walk";

export const characterPoses = { idle, walk, run };
export type CharacterPoseName = keyof typeof characterPoses;

export function isCharacterPoseName(value: string | null): value is CharacterPoseName {
  return value !== null && Object.hasOwn(characterPoses, value);
}
