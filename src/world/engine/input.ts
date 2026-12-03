import { useInputStore } from "../../state/inputStore";
import { useWorldStore } from "../../state/worldStore";
import { measureTouchPair, readCameraGesture } from "./cameraGesture";
import { mergeInput, movementKeys, type CameraForward } from "./inputIntent";

const heldKeys = new Set([...Object.values(movementKeys).flat(), "shift"]);
const interactKeys = new Set(["e", "enter", " "]);

export function bindInput(dioramaCanvas?: HTMLCanvasElement) {
  const keys = new Set<string>();
  let interact = false;
  let cancel = false;
  const gestures = dioramaCanvas && bindDioramaGestures(dioramaCanvas);

  function keyDown(event: KeyboardEvent) {
    if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
    const key = event.key.toLowerCase();
    const target = event.target;
    if (target instanceof HTMLElement && (target.isContentEditable || target.closest("input, textarea, select"))) return;
    if ((key === "enter" || key === " ") && target instanceof Element &&
      target.closest("button, a[href], summary, [role='button']")) return;

    if (dioramaCanvas && ["q", "e", "-", "_", "+", "=", "z"].includes(key)) {
      event.preventDefault();
      if (event.repeat) return;
      const { rotate, setZoom, zoom } = useWorldStore.getState();
      if (key === "q" || key === "e") rotate(key === "q" ? -1 : 1);
      else if (key === "z") setZoom(zoom === 0 ? -1 : 0);
      else setZoom(key === "-" || key === "_" ? -1 : 0);
    } else if (heldKeys.has(key)) {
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
    gestures?.clear();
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
      gestures?.dispose();
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
      window.removeEventListener("blur", clear);
      document.removeEventListener("visibilitychange", visibilityChange);
      clear();
    },
  };
}

function bindDioramaGestures(canvas: HTMLCanvasElement) {
  const listeners = new AbortController();
  const { signal } = listeners;
  const touches = new Map<number, { x: number; y: number }>();
  let start: ReturnType<typeof measureTouchPair> | null = null;

  function measure() {
    if (touches.size !== 2) return null;
    const [first, second] = touches.values();
    return measureTouchPair(first, second);
  }

  canvas.addEventListener("wheel", (event) => {
    const { zoomAvailable, setZoom } = useWorldStore.getState();
    if (!zoomAvailable || event.ctrlKey || !event.deltaY) return;
    event.preventDefault();
    setZoom(event.deltaY > 0 ? -1 : 0);
  }, { passive: false, signal });

  canvas.addEventListener("pointerdown", (event) => {
    if (event.pointerType !== "touch") return;
    canvas.setPointerCapture(event.pointerId);
    touches.set(event.pointerId, { x: event.clientX, y: event.clientY });
    start = measure();
  }, { signal });

  canvas.addEventListener("pointermove", (event) => {
    if (!touches.has(event.pointerId)) return;
    touches.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const current = start && measure();
    if (!start || !current) return;
    if (start.span < 16) {
      start = current;
      return;
    }
    const gesture = readCameraGesture(start, current);
    if (!gesture) return;
    const { rotate, setZoom } = useWorldStore.getState();
    if (gesture.rotate !== undefined) rotate(gesture.rotate);
    else setZoom(gesture.zoom);
    // Holding the same pair down should never repeat a discrete step.
    start = null;
  }, { signal });

  function removeTouch(event: PointerEvent) {
    if (touches.delete(event.pointerId)) start = measure();
  }

  canvas.addEventListener("pointerup", removeTouch, { signal });
  canvas.addEventListener("pointercancel", removeTouch, { signal });
  canvas.addEventListener("lostpointercapture", removeTouch, { signal });

  return {
    clear() {
      touches.clear();
      start = null;
    },
    dispose: () => listeners.abort(),
  };
}
