import { useInputStore } from "../../state/inputStore";
import { mergeInput, movementKeys, type CameraForward } from "./inputIntent";

const heldKeys = new Set([...Object.values(movementKeys).flat(), "shift"]);
const interactKeys = new Set(["e", "enter", " "]);

export function bindInput() {
  const keys = new Set<string>();
  let interact = false;
  let cancel = false;

  function keyDown(event: KeyboardEvent) {
    if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
    const key = event.key.toLowerCase();
    const target = event.target;
    if (target instanceof HTMLElement && (target.isContentEditable || target.closest("input, textarea, select"))) return;
    if ((key === "enter" || key === " ") && target instanceof Element &&
      target.closest("button, a[href], summary, [role='button']")) return;

    if (heldKeys.has(key)) {
      if (key !== "shift") event.preventDefault();
      keys.add(key);
    } else if (interactKeys.has(key) || key === "escape") {
      event.preventDefault();
      if (event.repeat) return;
      if (key === "escape") cancel = true;
      else interact = true;
    }
  }

  function keyUp(event: KeyboardEvent) {
    const key = event.key.toLowerCase();
    if (key === "shift" && event.shiftKey) return;
    keys.delete(key);
  }

  function clear() {
    keys.clear();
    interact = false;
    cancel = false;
    useInputStore.setState(useInputStore.getInitialState());
  }

  function visibilityChange() {
    if (document.hidden) clear();
  }

  window.addEventListener("keydown", keyDown);
  window.addEventListener("keyup", keyUp);
  window.addEventListener("blur", clear);
  document.addEventListener("visibilitychange", visibilityChange);

  return {
    read(cameraForward: CameraForward) {
      const { touchInteract, touchMove, touchRun } = useInputStore.getState();
      const intent = mergeInput({ keys, interact, cancel, touchInteract, touchMove, touchRun }, cameraForward);
      interact = false;
      cancel = false;
      if (touchInteract) useInputStore.setState({ touchInteract: false });
      return intent;
    },
    dispose() {
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
      window.removeEventListener("blur", clear);
      document.removeEventListener("visibilitychange", visibilityChange);
      clear();
    },
  };
}
