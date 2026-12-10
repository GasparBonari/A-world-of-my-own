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

export const characterExpressions = { neutral: "Relaxed", grin: "Grin", focused: "Focused" };
export type CharacterExpression = keyof typeof characterExpressions;

export function isCharacterExpression(value: string | null): value is CharacterExpression {
  return value !== null && Object.hasOwn(characterExpressions, value);
}

export function expressionForPose(pose?: CharacterPoseName | "stand"): CharacterExpression {
  return pose === "interact" ? "grin" : "neutral";
}
