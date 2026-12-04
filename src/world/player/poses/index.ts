import { idle } from "./idle";
import { interact } from "./interact";
import { run } from "./run";
import { sit } from "./sit";
import { typing } from "./type";
import { walk } from "./walk";

export const characterPoses = { idle, walk, run, interact, sit, type: typing };
export type CharacterPoseName = keyof typeof characterPoses;

export function isCharacterPoseName(value: string | null): value is CharacterPoseName {
  return value !== null && Object.hasOwn(characterPoses, value);
}
