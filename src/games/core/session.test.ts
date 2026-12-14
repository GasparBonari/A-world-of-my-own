import { expect, it } from "vitest";
import { transition, type GameEvent, type GameSession } from "./session";

const open = { type: "open", game: "snowboard" } as const;
const intro = transition(null, open);
const countdown = transition(intro, { type: "start" });
const playing = transition(countdown, { type: "tick", elapsedMs: 3000 });
const scored = transition(playing, { type: "score", event: { type: "trick", points: 100 } });
const paused = transition(scored, { type: "pause" });
const result = transition(scored, { type: "finish", elapsedMs: 55123.4 });

it("opens, starts, counts down and starts a run at zero", () => {
  expect(intro).toMatchObject({ game: "snowboard", phase: "intro", score: { points: 0, combo: 0 } });
  expect(countdown).toMatchObject({ phase: "countdown", remainingMs: 3000 });
  const nearStart = transition(countdown, { type: "tick", elapsedMs: 2999 });
  expect(nearStart).toMatchObject({ phase: "countdown", remainingMs: 1 });
  expect(transition(nearStart, { type: "tick", elapsedMs: 1 })).toEqual(playing);
  expect(playing).toMatchObject({ phase: "playing", score: { points: 0, combo: 0 } });
});

it("freezes a partially elapsed countdown and resumes from the same point", () => {
  const partial = transition(countdown, { type: "tick", elapsedMs: 1200 });
  const held = transition(partial, { type: "pause" });
  expect(held).toMatchObject({ phase: "paused", resumeTo: { phase: "countdown", remainingMs: 1800 } });
  expect(transition(held, { type: "tick", elapsedMs: 3000 })).toBe(held);
  expect(transition(held, { type: "resume" })).toEqual(partial);
});

it("preserves score through a pause and finish and resets it on retry", () => {
  expect(paused).toMatchObject({ phase: "paused", score: { points: 100, combo: 1 } });
  expect(transition(paused, { type: "resume" })).toEqual(scored);
  expect(result).toMatchObject({ phase: "result", score: { points: 100, combo: 1 }, elapsedMs: 55123 });
  expect(transition(result, { type: "retry" })).toEqual(countdown);
});

it("keeps untimed games and invalid times out of the result clock", () => {
  expect(transition(playing, { type: "finish" })).toMatchObject({ phase: "result", elapsedMs: null });
  expect(transition(playing, { type: "finish", elapsedMs: NaN })).toMatchObject({ phase: "result", elapsedMs: null });
});

it("can leave from any stage and reopen the same game", () => {
  for (const stage of [intro, countdown, playing, paused, result]) {
    const left = transition(stage, { type: "leave" });
    expect(left).toBeNull();
    expect(transition(left, open)).toEqual(intro);
  }
});

it("ignores out-of-phase events and invalid countdown deltas", () => {
  const ignored: [GameSession | null, GameEvent][] = [
    [null, { type: "start" }], [intro, { type: "finish" }], [intro, open],
    [countdown, { type: "tick", elapsedMs: -1 }], [countdown, { type: "tick", elapsedMs: NaN }],
    [countdown, { type: "finish" }], [playing, { type: "start" }], [playing, { type: "retry" }],
    [paused, { type: "score", event: { type: "points", points: 100 } }], [paused, { type: "finish" }],
    [result, { type: "finish" }], [result, { type: "start" }],
  ];
  for (const [session, event] of ignored) expect(transition(session, event)).toBe(session);
});

it("opens a free ride straight into play, pauses and resumes it, and keeps it open until the player leaves", () => {
  const riding = transition(null, { type: "open", game: "surf" });
  expect(riding).toMatchObject({ game: "surf", phase: "playing", score: { points: 0 } });
  expect(transition(riding, { type: "finish", elapsedMs: 1000 })).toBe(riding);
  const held = transition(riding, { type: "pause" });
  expect(held).toMatchObject({ phase: "paused", resumeTo: { phase: "playing" } });
  expect(transition(held, { type: "resume" })).toEqual(riding);
  expect(transition(riding, { type: "leave" })).toBeNull();
});

it("banks each free-ride wave on its own and keeps the session's best", () => {
  const riding = transition(null, { type: "open", game: "surf" });
  expect(riding?.waves).toEqual({ count: 0, last: null, best: null });
  const ride = (session: GameSession | null, points: number) =>
    transition(transition(transition(session, { type: "score", event: { type: "trick", points } }), { type: "score",
      event: { type: "trick", points } }), { type: "endWave" });
  const first = ride(riding, 100);
  expect(first).toMatchObject({ phase: "playing", score: { points: 0, combo: 0 }, waves: { count: 1, last: 300, best: 300 } });
  const second = ride(first, 20);
  expect(second?.waves).toEqual({ count: 2, last: 60, best: 300 });
  const paused = transition(second, { type: "pause" });
  expect(transition(paused, { type: "endWave" })).toBe(paused);
  expect(transition(paused, { type: "resume" })?.waves).toEqual(second?.waves);
});

it("drops a pointless wave's combo without counting it, and ignores wave ends outside a free ride", () => {
  const riding = transition(null, { type: "open", game: "surf" });
  expect(transition(riding, { type: "endWave" })).toBe(riding);
  const comboOnly = { ...riding!, score: { points: 0, combo: 2 } };
  expect(transition(comboOnly, { type: "endWave" })).toMatchObject({ score: { points: 0, combo: 0 }, waves: { count: 0 } });
  expect(transition(scored, { type: "endWave" })).toBe(scored);
  expect(transition(result, { type: "retry" })?.waves).toEqual(scored?.waves);
});
