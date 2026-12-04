import { useInputStore } from "../../state/inputStore";
import { useUiStore } from "../../state/uiStore";
import { useWorldStore } from "../../state/worldStore";
import { measureTouchPair, readCameraGesture, readExplorePinch } from "./cameraGesture";
import { mergeInput, movementKeys, type CameraForward } from "./inputIntent";

const heldKeys = new Set([...Object.values(movementKeys).flat(), "shift"]);
const interactKeys = new Set(["enter", " "]);

export function bindInput(canvas: HTMLCanvasElement, behindHero = false) {
  const keys = new Set<string>();
  let interact = false;
  let cancel = false;
  const gestures = bindCameraGestures(canvas);
  const unsubscribe = useWorldStore.subscribe((state, previous) => {
    if (state.cameraMode === previous.cameraMode) return;
    gestures.clear();
    keys.delete("q");
    keys.delete("e");
  });
  const blocked = ({ panel, settingsOpen, heroDismissed }: ReturnType<typeof useUiStore.getState>) =>
    Boolean(panel || settingsOpen || (behindHero && !heroDismissed));
  // The keyboard belongs to the landing page or dialog until the visitor starts playing.
  const unsubscribePanel = useUiStore.subscribe((state, previous) => {
    if (blocked(state) && !blocked(previous)) clear();
  });

  function keyDown(event: KeyboardEvent) {
    if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
    if (blocked(useUiStore.getState())) return;
    const key = event.key.toLowerCase();
    const target = event.target;
    if (target instanceof HTMLElement && (target.isContentEditable || target.closest("input, textarea, select"))) return;
    if ((key === "enter" || key === " ") && target instanceof Element &&
      target.closest("button, a[href], summary, [role='button']")) return;

    if (["q", "e", "v", "-", "_", "+", "=", "z"].includes(key)) {
      event.preventDefault();
      const { cameraMode, exploreFar, rotate, setZoom, toggleCameraMode, zoom } = useWorldStore.getState();
      if (cameraMode === "explore" && (key === "q" || key === "e")) {
        keys.add(key);
        return;
      }
      if (event.repeat) return;
      if (key === "q" || key === "e") rotate(key === "q" ? -1 : 1);
      else if (key === "v") toggleCameraMode();
      else if (key === "z") setZoom((cameraMode === "explore" ? !exploreFar : zoom === 0) ? -1 : 0);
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
    gestures.clear();
    keys.clear();
    interact = false;
    cancel = false;
    useInputStore.setState(useInputStore.getInitialState());
    useWorldStore.setState({ orbitButton: 0, orbitStep: 0 });
  }

  function visibilityChange() {
    if (document.hidden) clear();
  }

  window.addEventListener("keydown", keyDown);
  window.addEventListener("keyup", keyUp);
  window.addEventListener("blur", clear);
  document.addEventListener("visibilitychange", visibilityChange);

  return {
    readOrbit() {
      const { orbitButton, orbitStep } = useWorldStore.getState();
      if (orbitStep) useWorldStore.setState({ orbitStep: 0 });
      return {
        ...gestures.read(),
        turn: Math.sign(Number(keys.has("e")) - Number(keys.has("q")) + orbitButton),
        step: orbitStep,
      };
    },
    read(cameraForward: CameraForward) {
      const { touchInteract, touchMove, touchRun } = useInputStore.getState();
      const intent = mergeInput({ keys, interact, cancel, touchInteract, touchMove, touchRun }, cameraForward);
      interact = false;
      cancel = false;
      if (touchInteract) useInputStore.setState({ touchInteract: false });
      return intent;
    },
    dispose() {
      unsubscribe();
      unsubscribePanel();
      gestures.dispose();
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
      window.removeEventListener("blur", clear);
      document.removeEventListener("visibilitychange", visibilityChange);
      clear();
    },
  };
}

export type WorldInput = ReturnType<typeof bindInput>;

function bindCameraGestures(canvas: HTMLCanvasElement) {
  const listeners = new AbortController();
  const { signal } = listeners;
  const touches = new Map<number, { x: number; y: number }>();
  let start: ReturnType<typeof measureTouchPair> | null = null;
  let drag: { id: number; x: number; y: number } | undefined;
  let x = 0;
  let y = 0;

  function measure() {
    if (touches.size !== 2) return null;
    const [first, second] = touches.values();
    return measureTouchPair(first, second);
  }

  canvas.addEventListener("wheel", (event) => {
    const { cameraMode, zoomAvailable, setZoom } = useWorldStore.getState();
    if ((cameraMode === "diorama" && !zoomAvailable) || event.ctrlKey || !event.deltaY) return;
    event.preventDefault();
    setZoom(event.deltaY > 0 ? -1 : 0);
  }, { passive: false, signal });

  canvas.addEventListener("pointerdown", (event) => {
    if (event.button !== 0) return;
    canvas.setPointerCapture(event.pointerId);
    const point = { x: event.clientX, y: event.clientY };
    const touch = event.pointerType === "touch";
    if (touch) {
      touches.set(event.pointerId, point);
      start = measure();
      if (touches.size > 1) drag = undefined;
    }
    if (useWorldStore.getState().cameraMode !== "explore" || (!touch && !event.isPrimary)) return;
    const { left, width } = canvas.getBoundingClientRect();
    if (!touch || (touches.size === 1 && point.x >= left + width / 2)) drag = { id: event.pointerId, ...point };
  }, { signal });

  canvas.addEventListener("pointermove", (event) => {
    if (drag?.id === event.pointerId) {
      x += drag.x - event.clientX;
      y += event.clientY - drag.y;
      drag.x = event.clientX;
      drag.y = event.clientY;
    }
    if (!touches.has(event.pointerId)) return;
    touches.set(event.pointerId, { x: event.clientX, y: event.clientY });
    const current = start && measure();
    if (!start || !current) return;
    if (start.span < 16) {
      start = current;
      return;
    }
    const { cameraMode, rotate, setZoom } = useWorldStore.getState();
    if (cameraMode === "explore") {
      const zoom = readExplorePinch(start, current);
      if (zoom === null) return;
      setZoom(zoom);
      start = null;
      return;
    }

    const gesture = readCameraGesture(start, current);
    if (!gesture) return;
    if (gesture.rotate !== undefined) rotate(gesture.rotate);
    else setZoom(gesture.zoom);
    // Holding the same pair down should never repeat a discrete step.
    start = null;
  }, { signal });

  function removePointer(event: PointerEvent) {
    if (touches.delete(event.pointerId)) start = measure();
    if (drag?.id === event.pointerId) drag = undefined;
  }

  canvas.addEventListener("pointerup", removePointer, { signal });
  canvas.addEventListener("pointercancel", removePointer, { signal });
  canvas.addEventListener("lostpointercapture", removePointer, { signal });

  return {
    read() {
      const orbit = { x, y, dragging: drag !== undefined || touches.size === 2 };
      x = y = 0;
      return orbit;
    },
    clear() {
      touches.clear();
      start = null;
      drag = undefined;
      x = y = 0;
    },
    dispose: () => listeners.abort(),
  };
}
