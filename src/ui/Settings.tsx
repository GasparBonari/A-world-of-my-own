"use client";

import { motionOptions, qualityOptions, useSettingsStore } from "../state/settingsStore";
import { useUiStore } from "../state/uiStore";
import { useWorldStore } from "../state/worldStore";
import { ControlList, keyboardControls, touchControls, useCoarsePointer } from "./ControlsHint";
import { Panel } from "./Panel";
import styles from "./Settings.module.css";

const qualityLabels = { auto: "Auto", low: "Low", medium: "Medium", high: "High" };
const motionLabels = { system: "Use system setting", on: "On", off: "Off" };
const cameraLabels = { diorama: "Diorama camera", explore: "Explore camera" };

function SettingsFields() {
  const { quality, reducedMotion, lite, setQuality, setReducedMotion, setLite } = useSettingsStore();
  const autoQuality = useWorldStore((state) => state.autoQuality);

  return (
    <div className={styles.fields}>
      <label className={styles.field}>
        Graphics quality
        <select value={quality} onChange={(event) => {
          const value = qualityOptions.find((option) => option === event.currentTarget.value);
          if (value) setQuality(value);
        }}>
          {qualityOptions.map((option) => (
            <option key={option} value={option}>
              {option === "auto" ? `Auto (${qualityLabels[autoQuality]})` : qualityLabels[option]}
            </option>
          ))}
        </select>
      </label>
      <label className={styles.field}>
        Reduced motion
        <select value={reducedMotion} onChange={(event) => {
          const value = motionOptions.find((option) => option === event.currentTarget.value);
          if (value) setReducedMotion(value);
        }}>
          {motionOptions.map((option) => <option key={option} value={option}>{motionLabels[option]}</option>)}
        </select>
      </label>
      <label className={styles.toggle}>
        <input type="checkbox" checked={lite} onChange={(event) => setLite(event.currentTarget.checked)}
          aria-describedby="lite-description" />
        Lite mode
      </label>
      <p className={styles.hint} id="lite-description">Browse the portfolio without loading the 3D island.</p>
    </div>
  );
}

function Controls() {
  const coarse = useCoarsePointer();
  return (
    <section className={styles.controls} aria-labelledby="settings-controls">
      <h3 id="settings-controls">Controls</h3>
      {(["diorama", "explore"] as const).map((camera) => (
        <div key={camera}>
          <h4>{cameraLabels[camera]}</h4>
          {coarse ? <p>{touchControls[camera]}</p> : <ControlList controls={keyboardControls[camera]} />}
        </div>
      ))}
    </section>
  );
}

export function Settings({ showTrigger }: { showTrigger: boolean }) {
  const open = useUiStore((state) => state.settingsOpen);

  function close() {
    useUiStore.setState({ settingsOpen: false });
    // Lite mode can bring back the landing page while the dialog is still open.
    if (!showTrigger) window.requestAnimationFrame(() => {
      if (document.activeElement === document.body) document.getElementById("main")?.focus();
    });
  }

  return (
    <>
      {showTrigger && (
        <button type="button" className={styles.trigger} aria-haspopup="dialog"
          onClick={() => useUiStore.setState({ settingsOpen: true })}>
          Settings
        </button>
      )}
      {open && (
        <Panel label="Settings" contentKey="settings" compact onClose={close}>
          <h2 className={styles.title}>Settings</h2>
          <SettingsFields />
          <Controls />
        </Panel>
      )}
    </>
  );
}
