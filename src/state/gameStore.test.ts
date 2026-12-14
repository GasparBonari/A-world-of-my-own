import { afterEach, expect, it, vi } from "vitest";
import { readRecord, recordKey, writeRecord } from "../games/core/records";
import type { GameEvent } from "../games/core/session";

afterEach(() => vi.unstubAllGlobals());

function finishRun(send: (event: GameEvent) => void, points: number) {
  send({ type: "start" });
  send({ type: "tick", elapsedMs: 3000 });
  send({ type: "score", event: { type: "points", points } });
  send({ type: "finish" });
}

it("reads valid records and ignores corrupt, invalid or unknown versions", () => {
  expect(readRecord(writeRecord(125))).toBe(125);
  expect(readRecord(writeRecord(0))).toBe(0);
  for (const saved of [null, "oops", "null", "[]", '{"version":2,"score":50}', '{"version":1,"score":-1}',
    '{"version":1,"score":1.5}', '{"version":1,"score":"50"}', '{"version":1}']) {
    expect(readRecord(saved)).toBeNull();
  }
});

it("keeps independent records across reloads, replaces a corrupt entry, and retains a higher or tied best", async () => {
  const data = new Map([[recordKey("snowboard"), "not JSON"], [recordKey("surf"), writeRecord(75)]]);
  vi.stubGlobal("window", { localStorage: {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
  } });
  vi.resetModules();
  const first = (await import("./gameStore")).useGameStore;
  first.getState().send({ type: "open", game: "snowboard" });
  expect(first.getState().best).toBeNull();
  finishRun(first.getState().send, 0);
  expect(first.getState()).toMatchObject({ best: 0, newRecord: true });
  expect(readRecord(data.get(recordKey("snowboard")) ?? null)).toBe(0);
  first.getState().send({ type: "retry" });
  finishRun(first.getState().send, 120);
  expect(first.getState()).toMatchObject({ best: 120, newRecord: true });
  expect(readRecord(data.get(recordKey("snowboard")) ?? null)).toBe(120);

  vi.resetModules();
  const reloaded = (await import("./gameStore")).useGameStore;
  const { send } = reloaded.getState();
  send({ type: "open", game: "snowboard" });
  expect(reloaded.getState().best).toBe(120);
  finishRun(send, 40);
  expect(reloaded.getState()).toMatchObject({ best: 120, newRecord: false });
  send({ type: "retry" });
  finishRun(send, 120);
  expect(reloaded.getState()).toMatchObject({ best: 120, newRecord: false });
  send({ type: "leave" });
  send({ type: "open", game: "surf" });
  expect(reloaded.getState().best).toBe(75);
});

it("keeps a record during the visit and clears controls on pause when storage throws", async () => {
  vi.stubGlobal("window", { get localStorage() { throw new Error("Unavailable"); } });
  vi.resetModules();
  const { useGameStore, gameInput } = await import("./gameStore");
  const { send } = useGameStore.getState();
  send({ type: "open", game: "snowboard" });
  finishRun(send, 30);
  send({ type: "leave" });
  send({ type: "open", game: "snowboard" });
  expect(useGameStore.getState().best).toBe(30);
  send({ type: "start" });
  send({ type: "tick", elapsedMs: 3000 });
  gameInput.press("jump", "key:Space");
  send({ type: "pause" });
  expect(gameInput.isHeld("jump")).toBe(false);
  expect(gameInput.takePress("jump")).toBe(false);
});

it("stores a free ride's best wave as the record, keeps it across reloads and flags each wave that beats it", async () => {
  const data = new Map<string, string>();
  vi.stubGlobal("window", { localStorage: {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
  } });
  const surfWave = (send: (event: GameEvent) => void, points: number) => {
    send({ type: "score", event: { type: "points", points } });
    send({ type: "endWave" });
  };
  vi.resetModules();
  const first = (await import("./gameStore")).useGameStore;
  first.getState().send({ type: "open", game: "surf" });
  expect(first.getState()).toMatchObject({ best: null, newRecord: false });
  surfWave(first.getState().send, 140);
  expect(first.getState()).toMatchObject({ best: 140, newRecord: true, session: { waves: { count: 1, last: 140, best: 140 } } });
  first.getState().send({ type: "score", event: { type: "trick", points: 10 } });
  expect(first.getState().newRecord).toBe(true);
  surfWave(first.getState().send, 90);
  expect(first.getState()).toMatchObject({ best: 140, newRecord: false, session: { waves: { count: 2, best: 140 } } });
  expect(readRecord(data.get(recordKey("surf")) ?? null)).toBe(140);

  vi.resetModules();
  const reloaded = (await import("./gameStore")).useGameStore;
  const { send } = reloaded.getState();
  send({ type: "open", game: "surf" });
  expect(reloaded.getState()).toMatchObject({ best: 140, session: { waves: { count: 0, best: null } } });
  surfWave(send, 140);
  expect(reloaded.getState()).toMatchObject({ best: 140, newRecord: false, session: { waves: { best: 140 } } });
  surfWave(send, 210);
  expect(reloaded.getState()).toMatchObject({ best: 210, newRecord: true });
  expect(readRecord(data.get(recordKey("surf")) ?? null)).toBe(210);
  send({ type: "leave" });
  expect(reloaded.getState()).toMatchObject({ best: null, newRecord: false, session: null });
});
