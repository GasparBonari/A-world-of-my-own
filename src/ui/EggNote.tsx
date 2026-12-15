"use client";

import { easterEggNotes } from "../content/easterEggs";
import { useInteractionStore } from "../state/interactionStore";
import styles from "./EggNote.module.css";

/** The note an easter egg shows (10.8). It closes with its button, Esc, or by walking away. */
export function EggNote() {
  const id = useInteractionStore((state) => state.note);
  const note = id ? easterEggNotes[id] : undefined;
  return (
    <div className={styles.anchor} role="status">
      {note && (
        <section className={styles.note} aria-label={note.title}>
          <div className={styles.text}>
            <h2 className={styles.title}>{note.title}</h2>
            <p className={styles.body}>{note.body}</p>
          </div>
          <button type="button" className={styles.close} aria-label="Close note"
            onClick={() => useInteractionStore.setState({ note: null })}>
            ×
          </button>
        </section>
      )}
    </div>
  );
}
