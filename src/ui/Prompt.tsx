"use client";

import { useLayoutEffect, useRef } from "react";
import { useInteractionStore } from "../state/interactionStore";
import { panelTitle } from "./panelTitle";
import styles from "./Prompt.module.css";

export function Prompt() {
  const focused = useInteractionStore((state) => state.focused);
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) return;
    function place({ point }: ReturnType<typeof useInteractionStore.getState>) {
      if (!element) return;
      element.dataset.positioned = String(Boolean(point));
      if (!point) return;
      element.style.setProperty("--prompt-x", `${point.x}%`);
      element.style.setProperty("--prompt-y", `${point.y}%`);
    }
    place(useInteractionStore.getState());
    return useInteractionStore.subscribe((state, previous) => {
      if (state.point !== previous.point) place(state);
    });
  }, []);

  const action = focused?.action;
  const title = action && ("panel" in action ? panelTitle(action.panel) : action.label);
  return (
    <div ref={ref} className={styles.anchor}>
      {title && (
        <button type="button" className={styles.prompt} aria-keyshortcuts="Enter Space"
          onClick={() => useInteractionStore.getState().trigger()}>
          <kbd aria-hidden="true">Enter · </kbd>{title}
        </button>
      )}
      <span className="mw-sr" role="status">{title ? `${title} nearby` : ""}</span>
    </div>
  );
}
