export type RunScore = { points: number; combo: number };

export type ScoreEvent =
  | { type: "points" | "trick"; points: number }
  | { type: "breakCombo" };

export const initialScore: RunScore = { points: 0, combo: 0 };

export function scoreRun(score: RunScore, event: ScoreEvent): RunScore {
  if (event.type === "breakCombo") return score.combo ? { ...score, combo: 0 } : score;
  if (!Number.isSafeInteger(event.points) || event.points <= 0) return score;

  const combo = event.type === "trick" ? score.combo + 1 : score.combo;
  const multiplier = event.type === "trick" ? Math.min(combo, 5) : 1;
  return { points: Math.min(score.points + event.points * multiplier, Number.MAX_SAFE_INTEGER), combo };
}
