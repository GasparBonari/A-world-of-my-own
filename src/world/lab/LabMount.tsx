"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { useWorldStore } from "../../state/worldStore";
import { isQualityTier, type QualityTier } from "../engine/quality";
import { isCharacterPoseName, type CharacterPoseName } from "../player/poses";
import { WorldMount } from "../WorldMount";
import { CharacterJointControls } from "./CharacterJointControls";
import { readCharacterJointPose } from "./characterJointPreview";
import styles from "./DebugOverlay.module.css";

const zoomableViewport = "(min-width: 700px)";

function subscribeToViewport(update: () => void) {
  const query = window.matchMedia(zoomableViewport);
  query.addEventListener("change", update);
  return () => query.removeEventListener("change", update);
}

function wideViewport() {
  return window.matchMedia(zoomableViewport).matches;
}

export function LabMount({ touchControls }: { touchControls: ReactNode }) {
  const searchParams = useSearchParams();
  const [selectedQuality, setSelectedQuality] = useState<QualityTier>();
  const model = searchParams.get("model") ?? "bench";
  const diorama = searchParams.get("scene") === "diorama";
  const inputPreview = diorama && searchParams.get("input") === "1";
  const ready = useWorldStore((state) => state.status === "ready");
  const characterPreview = !diorama && model === "character";
  const [jointPose, setJointPose] = useState(() => readCharacterJointPose(searchParams));
  const [selectedPose, setSelectedPose] = useState<CharacterPoseName | "joint">();
  const requestedPose = searchParams.get("pose");
  const poseMode = selectedPose ?? (isCharacterPoseName(requestedPose) ? requestedPose : "joint");
  const pose = characterPreview && poseMode !== "joint" ? poseMode : undefined;
  const requestedFrame = searchParams.get("frame");
  const frame = requestedFrame !== null && /^\d+$/.test(requestedFrame) ? Number(requestedFrame) : NaN;
  const poseFrame = pose && selectedPose === undefined && Number.isSafeInteger(frame) ? frame : undefined;
  const perspective = searchParams.get("cam") === "persp";
  const initialView = Number(searchParams.get("view"));
  const viewFromUrl = Number.isInteger(initialView) && initialView >= 0 && initialView < 4 ? initialView : 0;
  const [view, setView] = useState<number>();
  const [zoomedOut, setZoomedOut] = useState<boolean>();
  const zoomFromUrl = searchParams.get("zoom") === "out";
  const isZoomedOut = zoomedOut ?? zoomFromUrl;
  const scale = searchParams.get("scale");
  const scaleOverride = scale?.trim() ? Number(scale) : undefined;
  const isWide = useSyncExternalStore(subscribeToViewport, wideViewport, () => false);
  const canZoom = diorama && !perspective && isWide && !Number.isSafeInteger(scaleOverride);
  const requestedQuality = searchParams.get("quality");
  const quality = selectedQuality ?? (isQualityTier(requestedQuality) ? requestedQuality : "medium");

  const rotate = useCallback((step: number) => {
    setView((current) => ((current ?? viewFromUrl) + step + 4) % 4);
  }, [viewFromUrl]);

  const toggleZoom = useCallback(() => {
    setZoomedOut((current) => !(current ?? zoomFromUrl));
  }, [zoomFromUrl]);

  useEffect(() => {
    if (!diorama && !characterPreview) return;
    function keyDown(event: KeyboardEvent) {
      if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.target instanceof HTMLSelectElement) return;
      const key = event.key.toLowerCase();
      if (key === "q" || (key === "e" && !inputPreview)) {
        event.preventDefault();
        rotate(key === "q" ? -1 : 1);
      }
      if (key === "z" && canZoom) {
        event.preventDefault();
        toggleZoom();
      }
    }

    window.addEventListener("keydown", keyDown);
    return () => window.removeEventListener("keydown", keyDown);
  }, [canZoom, characterPreview, diorama, inputPreview, rotate, toggleZoom]);

  if (!diorama && !/^[a-z0-9_]+$/.test(model)) return <p>Invalid model name.</p>;

  return (
    <>
      <WorldMount
        key={diorama ? "scene:diorama" : model}
        lab={{
          model,
          diorama,
          view: view ?? viewFromUrl,
          grid: searchParams.get("grid") === "1",
          spin: searchParams.get("spin") === "1",
          perspective,
          atlasPreview: searchParams.get("atlas") === "1",
          scaleOverride,
          scaleOffset: canZoom && !isZoomedOut ? 1 : 0,
          quality,
          inputPreview,
          grade: searchParams.get("lut") === "identity" ? "identity" : undefined,
          jointPose: characterPreview ? jointPose : undefined,
          pose,
          poseFrame,
        }}
      />
      <label className={`${styles.readout} ${styles.quality}`}>
        Quality
        <select value={quality} onChange={(event) => {
          const value = event.currentTarget.value;
          if (isQualityTier(value)) setSelectedQuality(value);
        }}>
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
      </label>
      {characterPreview && (
        <CharacterJointControls
          pose={jointPose}
          mode={poseMode}
          onChange={setJointPose}
          onModeChange={setSelectedPose}
        />
      )}
      {(diorama || characterPreview) && (
        <div
          className={inputPreview ? `${styles.camera} ${styles.inputCamera}` : styles.camera}
          role="group"
          aria-label="Lab camera"
        >
          <button type="button" onClick={() => rotate(-1)}>Rotate left (Q)</button>
          <button type="button" onClick={() => rotate(1)}>{inputPreview ? "Rotate right" : "Rotate right (E)"}</button>
          {canZoom && (
            <button type="button" aria-pressed={isZoomedOut} onClick={toggleZoom}>
              Zoom out (Z)
            </button>
          )}
        </div>
      )}
      {inputPreview && ready && <div className={styles.inputTouchControls}>{touchControls}</div>}
    </>
  );
}
