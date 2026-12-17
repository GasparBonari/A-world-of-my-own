import { initialScore, scoreRun, type RunScore, type ScoreEvent } from "./scoring";

export type GameId = "snowboard" | "surf";

type ActiveRun = { phase: "countdown"; remainingMs: number } | { phase: "playing" };
type RunStage = ActiveRun | { phase: "paused"; resumeTo: ActiveRun } | { phase: "intro" }
  | { phase: "result"; elapsedMs: number | null };
/** A free ride's scored waves: how many, the last one's points and the session's best. */
export type WaveLog = { count: number; last: number | null; best: number | null };
export type GameSession = { game: GameId; score: RunScore; waves: WaveLog } & RunStage;

export type GameEvent =
  | { type: "open"; game: GameId }
  | { type: "tick"; elapsedMs: number }
  | { type: "score"; event: ScoreEvent }
  | { type: "finish"; elapsedMs?: number }
  | { type: "start" | "pause" | "resume" | "retry" | "leave" | "endWave" };

const countdownMs = 3000;
/** Free rides open straight into play and stay open until the player leaves: no countdown, finish or result (D111). */
const freeRide: Readonly<Record<GameId, boolean>> = { snowboard: false, surf: true };
const noWaves: WaveLog = { count: 0, last: null, best: null };

export function transition(session: GameSession | null, event: GameEvent): GameSession | null {
  if (!session) {
    if (event.type !== "open") return null;
    return { game: event.game, phase: freeRide[event.game] ? "playing" : "intro", score: initialScore, waves: noWaves };
  }
  if (event.type === "leave") return null;

  const { game, score, waves } = session;
  switch (session.phase) {
    case "intro":
    case "result":
      if (event.type === (session.phase === "intro" ? "start" : "retry")) {
        return { game, waves, phase: "countdown", remainingMs: countdownMs, score: initialScore };
      }
      break;
    case "countdown":
      if (event.type === "tick" && Number.isFinite(event.elapsedMs) && event.elapsedMs > 0) {
        const remainingMs = session.remainingMs - event.elapsedMs;
        return remainingMs > 0 ? { ...session, remainingMs } : { game, score, waves, phase: "playing" };
      }
      if (event.type === "pause") {
        return { game, score, waves, phase: "paused", resumeTo: { phase: "countdown", remainingMs: session.remainingMs } };
      }
      break;
    case "playing":
      if (event.type === "pause") return { game, score, waves, phase: "paused", resumeTo: { phase: "playing" } };
      if (event.type === "finish" && !freeRide[game]) {
        const { elapsedMs } = event;
        const time = elapsedMs !== undefined && Number.isFinite(elapsedMs) && elapsedMs >= 0 ? Math.round(elapsedMs) : null;
        return { game, score, waves, phase: "result", elapsedMs: time };
      }
      // Each wave scores on its own: bank it and start the next from zero.
      if (event.type === "endWave" && freeRide[game]) {
        const { points } = score;
        if (points > 0) {
          const best = Math.max(points, waves.best ?? 0);
          return { game, phase: "playing", score: initialScore, waves: { count: waves.count + 1, last: points, best } };
        }
        if (score !== initialScore) return { ...session, score: initialScore };
      }
      if (event.type === "score") {
        const nextScore = scoreRun(score, event.event);
        if (nextScore !== score) return { ...session, score: nextScore };
      }
      break;
    case "paused":
      if (event.type === "resume") return { game, score, waves, ...session.resumeTo };
      break;
  }
  return session;
}
