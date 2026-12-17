"use client";

import { motionOptions, qualityOptions, timeOfDayOptions, useSettingsStore } from "../state/settingsStore";
import { useUiStore } from "../state/uiStore";
import { useWorldStore } from "../state/worldStore";
import { ControlList, keyboardControls, touchControls, useCoarsePointer } from "./ControlsHint";
import { Panel } from "./Panel";
import styles from "./Settings.module.css";

const qualityLabels = { auto: "Auto", low: "Low", medium: "Medium", high: "High" };
const motionLabels = { system: "Use system setting", on: "On", off: "Off" };
const timeOfDayLabels = { clock: "Local clock", morning: "Morning", day: "Day", goldenHour: "Golden hour", night: "Night" };
const cameraLabels = { diorama: "Diorama camera", explore: "Explore camera" };

function SettingsFields() {
  const {
    quality, timeOfDay, reducedMotion, lite, sound, setQuality, setTimeOfDay, setReducedMotion, setLite, setSound,
  } = useSettingsStore();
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
        Time of day
        <select value={timeOfDay} onChange={(event) => {
          const value = timeOfDayOptions.find((option) => option === event.currentTarget.value);
          if (value) setTimeOfDay(value);
        }}>
          {timeOfDayOptions.map((option) => <option key={option} value={option}>{timeOfDayLabels[option]}</option>)}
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
        <span className={styles.toggleCopy}>
          <span id="lite-label">Lite mode</span>
          <span className={styles.hint} id="lite-description">Browse without the 3D island.</span>
        </span>
        <input type="checkbox" role="switch" checked={lite} onChange={(event) => setLite(event.currentTarget.checked)}
          aria-labelledby="lite-label" aria-describedby="lite-description" />
      </label>
      <label className={styles.toggle}>
        <span className={styles.toggleCopy}>
          <span id="sound-label">Sound</span>
          <span className={styles.hint} id="sound-description">Island ambience and snowboarding sounds.</span>
        </span>
        <input type="checkbox" role="switch" checked={sound} onChange={(event) => setSound(event.currentTarget.checked)}
          aria-labelledby="sound-label" aria-describedby="sound-description" />
      </label>
    </div>
  );
}

function Controls() {
  const coarse = useCoarsePointer();
  return (
    <details className={styles.controls}>
      <summary>Controls</summary>
      <div className={styles.guides}>
        {(["explore", "diorama"] as const).map((camera) => (
          <div className={styles.guide} key={camera}>
            <h3>{cameraLabels[camera]}</h3>
            {coarse ? <p>{touchControls[camera]}</p> : <ControlList controls={keyboardControls[camera]} />}
          </div>
        ))}
      </div>
    </details>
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
        <Panel label="Settings" contentKey="settings" compact showTitle onClose={close}>
          <div className={styles.body}>
            <SettingsFields />
            <Controls />
          </div>
        </Panel>
      )}
    </>
  );
}
