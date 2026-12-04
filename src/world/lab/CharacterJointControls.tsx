"use client";

import { isCharacterPoseName, type CharacterPoseName } from "../player/poses";
import { characterJoints, jointAngleLimit, jointAxes, restAngles, type CharacterJointPose } from "./characterJointPreview";
import styles from "./CharacterJointControls.module.css";
import overlayStyles from "./DebugOverlay.module.css";

export function CharacterJointControls({ pose, mode, onChange, onModeChange }: {
  pose: CharacterJointPose;
  mode: CharacterPoseName | "joint";
  onChange: (pose: CharacterJointPose) => void;
  onModeChange: (mode: CharacterPoseName | "joint") => void;
}) {
  return (
    <fieldset className={`${overlayStyles.readout} ${styles.controls}`}>
      <legend>Character pose</legend>
      <select aria-label="Character pose" value={mode} onChange={(event) => {
        const value = event.currentTarget.value;
        if (value === "joint" || isCharacterPoseName(value)) onModeChange(value);
      }}>
        <option value="joint">Joint editor</option>
        <option value="idle">Idle</option>
        <option value="walk">Walk</option>
        <option value="run">Run</option>
        <option value="interact">Interact</option>
        <option value="sit">Sit</option>
        <option value="type">Type</option>
      </select>
      {mode === "joint" && (
        <>
          <select aria-label="Character joint" value={pose.joint} onChange={(event) => {
            const selected = characterJoints.find(([id]) => id === event.currentTarget.value);
            if (selected) onChange({ joint: selected[0], angles: restAngles });
          }}>
            {characterJoints.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
          {jointAxes.map((axis) => (
            <label className={styles.rotation} key={axis}>
              <span>{axis.toUpperCase()} rotation</span>
              <input
                type="range"
                min={-jointAngleLimit}
                max={jointAngleLimit}
                value={pose.angles[axis]}
                aria-valuetext={`${pose.angles[axis]}°`}
                onChange={(event) => onChange({
                  joint: pose.joint,
                  angles: { ...pose.angles, [axis]: event.currentTarget.valueAsNumber },
                })}
              />
              <span aria-hidden="true">{pose.angles[axis]}°</span>
            </label>
          ))}
          <button type="button" onClick={() => onChange({ ...pose, angles: restAngles })}>Reset pose</button>
        </>
      )}
    </fieldset>
  );
}
