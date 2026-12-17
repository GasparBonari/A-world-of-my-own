import { expect, it } from "vitest";
import { activeStage, showStage, type Stage } from "./stage";

const stage = () => ({ scene: { visible: false }, camera: {} }) as unknown as Stage;

it("shows a stage until its own hide, which leaves a newer stage shown", () => {
  const first = stage();
  const second = stage();
  const hideFirst = showStage(first);
  expect(activeStage()).toBe(first);
  expect(first.scene.visible).toBe(true);
  const hideSecond = showStage(second);
  hideFirst();
  expect(activeStage()).toBe(second);
  expect(first.scene.visible).toBe(false);
  hideSecond();
  expect(activeStage()).toBeNull();
  expect(second.scene.visible).toBe(false);
});
