import { expect, it } from "vitest";
import { actionForKey, createGameInput, gameActions, gameControls } from "./input";

it("maps the displayed keyboard shortcuts to the same actions as touch controls", () => {
  for (const action of gameActions) {
    for (const key of gameControls[action].keys) expect(actionForKey(key)).toBe(action);
  }
  expect(actionForKey(" ")).toBe("jump");
  expect(actionForKey("ArrowUp")).toBe("paddle");
  expect(actionForKey("Tab")).toBeUndefined();
});

it("holds an action until all its sources release and buffers a quick tap once", () => {
  const input = createGameInput();
  input.press("jump", "key:Space");
  expect(input.takePress("jump")).toBe(true);
  input.press("jump", "touch:1");
  input.release("key:Space");
  expect(input.isHeld("jump")).toBe(true);
  expect(input.takePress("jump")).toBe(false);
  input.release("touch:1");
  expect(input.isHeld("jump")).toBe(false);

  input.press("jump", "touch:1");
  input.release("touch:1");
  expect(input.takePress("jump")).toBe(true);
  expect(input.takePress("jump")).toBe(false);
});

it("clears both held input and buffered actions", () => {
  const input = createGameInput();
  input.press("left", "touch:1");
  input.press("right", "touch:2");
  input.clear();
  for (const action of gameActions) {
    expect(input.isHeld(action)).toBe(false);
    expect(input.takePress(action)).toBe(false);
  }
});
