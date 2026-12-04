"use client";

import { useCallback, useEffect, useRef, type PointerEvent } from "react";
import { useInputStore } from "../state/inputStore";
import { useInteractionStore } from "../state/interactionStore";
import styles from "./TouchControls.module.css";

export function TouchControls({ interaction = "always" }: { interaction?: "always" | "nearby" }) {
  const pointer = useRef<number | null>(null);
  const thumb = useRef<HTMLSpanElement>(null);
  const running = useInputStore((state) => state.touchRun);
  const nearby = useInteractionStore((state) => state.focused !== null);

  function moveJoystick(event: PointerEvent<HTMLDivElement>) {
    if (pointer.current !== event.pointerId) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = event.clientX - (bounds.left + bounds.width / 2);
    const y = bounds.top + bounds.height / 2 - event.clientY;
    const divisor = Math.max(bounds.width / 3, Math.hypot(x, y));
    useInputStore.setState({ touchMove: { x: x / divisor, y: y / divisor } });
  }

  function startJoystick(event: PointerEvent<HTMLDivElement>) {
    if (pointer.current !== null || event.button !== 0) return;
    pointer.current = event.pointerId;
    event.currentTarget.setPointerCapture(event.pointerId);
    moveJoystick(event);
  }

  const clearJoystick = useCallback(() => {
    pointer.current = null;
    useInputStore.setState({ touchMove: useInputStore.getInitialState().touchMove });
  }, []);

  function endJoystick(event: PointerEvent<HTMLDivElement>) {
    if (pointer.current === event.pointerId) clearJoystick();
  }

  useEffect(() => {
    const unsubscribe = useInputStore.subscribe(({ touchMove }, previous) => {
      if (touchMove === previous.touchMove || !thumb.current) return;
      thumb.current.style.transform = `translate(${touchMove.x * 100}%, ${-touchMove.y * 100}%)`;
    });

    function visibilityChange() {
      if (document.hidden) clearJoystick();
    }

    window.addEventListener("blur", clearJoystick);
    document.addEventListener("visibilitychange", visibilityChange);
    return () => {
      window.removeEventListener("blur", clearJoystick);
      document.removeEventListener("visibilitychange", visibilityChange);
      unsubscribe();
      clearJoystick();
    };
  }, [clearJoystick]);

  return (
    <div className={styles.controls} role="group" aria-label="Touch controls">
      <div
        className={styles.joystick}
        aria-hidden="true"
        onPointerDown={startJoystick}
        onPointerMove={moveJoystick}
        onPointerUp={endJoystick}
        onPointerCancel={endJoystick}
        onLostPointerCapture={endJoystick}
      >
        <span className={styles.thumb} ref={thumb} />
      </div>
      <div className={styles.actions}>
        <button type="button" aria-pressed={running} onClick={() => useInputStore.setState((state) => ({
          touchRun: !state.touchRun,
        }))}>
          Run
        </button>
        {(interaction === "always" || nearby) && (
          <button type="button" onClick={() => useInputStore.setState({ touchInteract: true })}>
            Interact
          </button>
        )}
      </div>
    </div>
  );
}
