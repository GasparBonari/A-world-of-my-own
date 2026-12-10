"use client";

import { useEffect, useId, useRef, useState } from "react";
import { useUiStore } from "../state/uiStore";
import { useWorldStore } from "../state/worldStore";
import { CameraControls } from "./CameraControls";
import styles from "./CameraMenu.module.css";

export function CameraMenu() {
  const [expanded, setExpanded] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const options = useId();

  useEffect(() => {
    if (!expanded) return;

    function dismissOutside(event: PointerEvent) {
      if (event.target instanceof Node && !menu.current?.contains(event.target)) setExpanded(false);
    }

    function dismissOnEscape(event: KeyboardEvent) {
      const { panel, settingsOpen } = useUiStore.getState();
      if (event.key !== "Escape" || panel || settingsOpen) return;
      event.preventDefault();
      setExpanded(false);
      trigger.current?.focus();
    }

    window.addEventListener("pointerdown", dismissOutside);
    window.addEventListener("keydown", dismissOnEscape, true);
    return () => {
      window.removeEventListener("pointerdown", dismissOutside);
      window.removeEventListener("keydown", dismissOnEscape, true);
      // Stop an orbit if the drawer closes while its button is held.
      if (useWorldStore.getState().orbitButton !== 0) useWorldStore.setState({ orbitButton: 0 });
    };
  }, [expanded]);

  return (
    <div ref={menu} className={styles.camera} role="group" aria-label="Island camera" onBlur={(event) => {
      if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) setExpanded(false);
    }}>
      <button type="button" className={styles.trigger} ref={trigger} aria-expanded={expanded}
        aria-controls={options} onClick={() => setExpanded((open) => !open)}>
        Camera<span className={styles.chevron} aria-hidden="true" />
      </button>
      <div id={options} className={styles.options} hidden={!expanded}>
        <CameraControls />
      </div>
    </div>
  );
}
