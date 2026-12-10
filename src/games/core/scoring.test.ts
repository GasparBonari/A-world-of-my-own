import { expect, it } from "vitest";
import { initialScore, scoreRun } from "./scoring";

it("multiplies consecutive tricks, caps the multiplier at five, and leaves pickups at face value", () => {
  let score = initialScore;
  for (let trick = 0; trick < 6; trick++) score = scoreRun(score, { type: "trick", points: 10 });
  expect(score).toEqual({ points: 200, combo: 6 });
  expect(scoreRun(score, { type: "points", points: 10 })).toEqual({ points: 210, combo: 6 });
});

it("breaks the combo without taking points and starts the next trick at one", () => {
  const broken = scoreRun({ points: 120, combo: 3 }, { type: "breakCombo" });
  expect(broken).toEqual({ points: 120, combo: 0 });
  expect(scoreRun(broken, { type: "trick", points: 40 })).toEqual({ points: 160, combo: 1 });
});

it("ignores invalid awards and keeps the total representable in a record", () => {
  for (const points of [0, -1, 0.1, NaN, Infinity]) {
    expect(scoreRun(initialScore, { type: "trick", points })).toBe(initialScore);
  }
  expect(scoreRun({ points: Number.MAX_SAFE_INTEGER - 1, combo: 2 }, { type: "trick", points: 40 }).points)
    .toBe(Number.MAX_SAFE_INTEGER);
});
