"use client";

import { useEffect, useId, useRef, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import { useSettingsStore } from "../state/settingsStore";
import styles from "./Panel.module.css";

type Props = {
  label: string;
  /** Changes when the panel shows something new, to reset scroll and focus. */
  contentKey: string;
  compact?: boolean;
  showTitle?: boolean;
  onClose: () => void;
  onClickCapture?: (event: MouseEvent<HTMLDialogElement>) => void;
  children: ReactNode;
};

const FOCUSABLE = 'a[href], button:not([disabled]), input, select, textarea, summary, [tabindex]:not([tabindex="-1"])';

/** Tab from the last control wraps to the first (and back), instead of leaving for the browser UI. */
function wrapTab(event: KeyboardEvent<HTMLDialogElement>) {
  if (event.key !== "Tab") return;
  const focusable = [...event.currentTarget.querySelectorAll<HTMLElement>(FOCUSABLE)];
  const first = focusable[0];
  const last = focusable[focusable.length - 1];
  const active = document.activeElement;
  if (event.shiftKey && (active === first || active === event.currentTarget)) {
    event.preventDefault();
    last?.focus();
  } else if (!event.shiftKey && active === last) {
    event.preventDefault();
    first?.focus();
  }
}

// A modal <dialog>: the browser makes the page behind it inert and reports Esc
// as `cancel`; wrapTab keeps Tab inside. Mounting opens it and unmounting
// closes it and returns focus to whatever opened it.
export function Panel({ label, contentKey, compact, showTitle, onClose, onClickCapture, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const reducedMotion = useSettingsStore((state) => state.reducedMotion);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const opener = document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus();
    };
  }, []);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    dialog.scrollTop = 0;
    dialog.focus();
  }, [contentKey]);

  return (
    <dialog
      ref={ref}
      className={compact ? `${styles.panel} ${styles.compact}` : styles.panel}
      aria-label={showTitle ? undefined : label}
      aria-labelledby={showTitle ? titleId : undefined}
      tabIndex={-1}
      data-mw-panel=""
      data-motion={reducedMotion === "on" ? "reduce" : reducedMotion === "off" ? "full" : "system"}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        // Only the backdrop targets the dialog itself; its content fills the box.
        if (event.target === event.currentTarget) onClose();
      }}
      onClickCapture={onClickCapture}
      onKeyDown={wrapTab}
    >
      <div className={showTitle ? `${styles.bar} ${styles.titledBar}` : styles.bar}>
        {showTitle && <h2 id={titleId} className={styles.title}>{label}</h2>}
        <button type="button" className={styles.close} onClick={onClose} aria-keyshortcuts="Escape">
          Close<kbd aria-hidden="true">Esc</kbd>
        </button>
      </div>
      <div className={styles.content}>{children}</div>
    </dialog>
  );
}
