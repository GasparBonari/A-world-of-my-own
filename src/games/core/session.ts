import { initialScore, scoreRun, type RunScore, type ScoreEvent } from "./scoring";

export type GameId = "snowboard" | "surf";

type ActiveRun = { phase: "countdown"; remainingMs: number } | { phase: "playing" };
type RunStage = ActiveRun | { phase: "paused"; resumeTo: ActiveRun } | { phase: "intro" }
  | { phase: "result"; elapsedMs: number | null };
export type GameSession = { game: GameId; score: RunScore } & RunStage;

export type GameEvent =
  | { type: "open"; game: GameId }
  | { type: "tick"; elapsedMs: number }
  | { type: "score"; event: ScoreEvent }
  | { type: "finish"; elapsedMs?: number }
  | { type: "start" | "pause" | "resume" | "retry" | "leave" };

const countdownMs = 3000;
/** Free rides open straight into play and stay open until the player leaves: no countdown, finish or result (D111). */
const freeRide: Readonly<Record<GameId, boolean>> = { snowboard: false, surf: true };

export function transition(session: GameSession | null, event: GameEvent): GameSession | null {
  if (!session) {
    if (event.type !== "open") return null;
    return { game: event.game, phase: freeRide[event.game] ? "playing" : "intro", score: initialScore };
  }
  if (event.type === "leave") return null;

  const { game, score } = session;
  switch (session.phase) {
    case "intro":
    case "result":
      if (event.type === (session.phase === "intro" ? "start" : "retry")) {
        return { game, phase: "countdown", remainingMs: countdownMs, score: initialScore };
      }
      break;
    case "countdown":
      if (event.type === "tick" && Number.isFinite(event.elapsedMs) && event.elapsedMs > 0) {
        const remainingMs = session.remainingMs - event.elapsedMs;
        return remainingMs > 0 ? { ...session, remainingMs } : { game, score, phase: "playing" };
      }
      if (event.type === "pause") {
        return { game, score, phase: "paused", resumeTo: { phase: "countdown", remainingMs: session.remainingMs } };
      }
      break;
    case "playing":
      if (event.type === "pause") return { game, score, phase: "paused", resumeTo: { phase: "playing" } };
      if (event.type === "finish" && !freeRide[game]) {
        const { elapsedMs } = event;
        const time = elapsedMs !== undefined && Number.isFinite(elapsedMs) && elapsedMs >= 0 ? Math.round(elapsedMs) : null;
        return { game, score, phase: "result", elapsedMs: time };
      }
      if (event.type === "score") {
        const nextScore = scoreRun(score, event.event);
        if (nextScore !== score) return { ...session, score: nextScore };
      }
      break;
    case "paused":
      if (event.type === "resume") return { game, score, ...session.resumeTo };
      break;
  }
  return session;
}
