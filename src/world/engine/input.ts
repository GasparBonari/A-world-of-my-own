import { useInputStore } from "../../state/inputStore";
import { useUiStore } from "../../state/uiStore";
import { useWorldStore } from "../../state/worldStore";
import { measureTouchPair, readCameraGesture, readExplorePinch } from "./cameraGesture";
import { mergeInput, movementKeys, type CameraForward } from "./inputIntent";

const heldKeys = new Set([...Object.values(movementKeys).flat(), "shift"]);
const interactKeys = new Set(["enter", " "]);

export function bindArrivalSkip(canvas: HTMLCanvasElement) {
  const listeners = new AbortController();
  const options = { signal: listeners.signal, passive: true };
  const skip = () => useWorldStore.getState().land(true);
  window.addEventListener("keydown", (event) => {
    if (!event.repeat) skip();
  }, options);
  canvas.addEventListener("pointerdown", skip, options);
  canvas.addEventListener("wheel", skip, options);
  canvas.addEventListener("touchstart", skip, options);
  return () => listeners.abort();
}

export function bindInput(canvas: HTMLCanvasElement, actions?: {
  cycle: () => boolean;
  tap: (x: number, y: number) => void;
}) {
  const keys = new Set<string>();
  let interact = false;
  let cancel = false;
  const gestures = bindCameraGestures(canvas, actions ? (x, y) => {
    if (!blocked(useUiStore.getState())) actions.tap(x, y);
  } : undefined);
  const unsubscribe = useWorldStore.subscribe((state, previous) => {
    if (state.game && !previous.game) clear();
    if (state.cameraMode === previous.cameraMode) return;
    gestures.clear();
    keys.delete("q");
    keys.delete("e");
  });
  const blocked = ({ panel, settingsOpen }: ReturnType<typeof useUiStore.getState>) =>
    Boolean(panel || settingsOpen || useWorldStore.getState().game);
  const unsubscribePanel = useUiStore.subscribe((state, previous) => {
    if (blocked(state) && !blocked(previous)) clear();
  });

  function keyDown(event: KeyboardEvent) {
    if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
    if (blocked(useUiStore.getState())) return;
    const key = event.key.toLowerCase();
    // A held skip key must be released before it can start moving the player.
    if (event.repeat && !keys.has(key)) return;
    const target = event.target;
    if (target instanceof HTMLElement && (target.isContentEditable || target.closest("input, textarea, select"))) return;
    if (key === "tab" || interactKeys.has(key)) {
      if (target instanceof Element && target.closest("button, a[href], summary, [role='button']")) return;
      if (key === "tab") {
        if (!event.shiftKey && !event.repeat && actions?.cycle()) event.preventDefault();
        return;
      }
    }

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
    blocked: () => blocked(useUiStore.getState()),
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

function bindCameraGestures(canvas: HTMLCanvasElement, onTap?: (x: number, y: number) => void) {
  const listeners = new AbortController();
  const { signal } = listeners;
  const touches = new Map<number, { x: number; y: number }>();
  let start: ReturnType<typeof measureTouchPair> | null = null;
  let drag: { id: number; x: number; y: number } | undefined;
  let tap: { id: number; x: number; y: number } | undefined;
  let x = 0;
  let y = 0;

  function movedFromTap(event: PointerEvent) {
    return tap && Math.hypot(event.clientX - tap.x, event.clientY - tap.y) > 8;
  }

  function measure() {
    if (touches.size !== 2) return null;
    const [first, second] = touches.values();
    return measureTouchPair(first, second);
  }

  canvas.addEventListener("wheel", (event) => {
    const { cameraMode, zoomAvailable, setZoom, game } = useWorldStore.getState();
    if ((cameraMode === "diorama" && !zoomAvailable) || game || event.ctrlKey || !event.deltaY) return;
    event.preventDefault();
    setZoom(event.deltaY > 0 ? -1 : 0);
  }, { passive: false, signal });

  canvas.addEventListener("pointerdown", (event) => {
    // A game owns the canvas, and the island's camera waits where it was.
    if (event.button !== 0 || useWorldStore.getState().game) return;
    canvas.setPointerCapture(event.pointerId);
    const point = { x: event.clientX, y: event.clientY };
    const touch = event.pointerType === "touch";
    if (touch) {
      touches.set(event.pointerId, point);
      start = measure();
      if (touches.size > 1) drag = undefined;
    }
    if (onTap) tap = event.isPrimary && touches.size <= 1 ? { id: event.pointerId, ...point } : undefined;
    if (useWorldStore.getState().cameraMode !== "explore" || (!touch && !event.isPrimary)) return;
    const { left, width } = canvas.getBoundingClientRect();
    if (!touch || (touches.size === 1 && point.x >= left + width / 2)) drag = { id: event.pointerId, ...point };
  }, { signal });

  canvas.addEventListener("pointermove", (event) => {
    if (tap?.id === event.pointerId && movedFromTap(event)) tap = undefined;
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
    if (tap?.id === event.pointerId) {
      const activate = event.type === "pointerup" && !movedFromTap(event);
      tap = undefined;
      if (activate) onTap?.(event.clientX, event.clientY);
    }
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
      tap = undefined;
      x = y = 0;
    },
    dispose: () => listeners.abort(),
  };
}
