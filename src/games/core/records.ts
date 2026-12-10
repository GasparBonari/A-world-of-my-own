import type { GameId } from "./session";

const recordVersion = 1;

export function recordKey(game: GameId) {
  return `my-world-game-record:${game}`;
}

export function readRecord(saved: string | null): number | null {
  if (saved === null) return null;
  try {
    const data: unknown = JSON.parse(saved);
    if (typeof data !== "object" || !data || !("version" in data) || data.version !== recordVersion || !("score" in data)) {
      return null;
    }
    const { score } = data;
    return typeof score === "number" && Number.isSafeInteger(score) && score >= 0 ? score : null;
  } catch {
    return null;
  }
}

export function writeRecord(score: number): string {
  return JSON.stringify({ version: recordVersion, score });
}
