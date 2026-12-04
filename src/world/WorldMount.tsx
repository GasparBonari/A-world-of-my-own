"use client";

import dynamic from "next/dynamic";
import { useEffect, type ReactNode } from "react";
import { useSettingsStore } from "../state/settingsStore";
import { useWorldStore } from "../state/worldStore";
import type { QualityTier } from "./engine/quality";
import type { TimeOfDayPreset } from "./environment/timeOfDay";
import type { CharacterJointPose } from "./lab/characterJointPreview";
import type { CharacterPoseName } from "./player/poses";
import type { TerrainPoint } from "./terrain/islandDef";
import { WorldErrorBoundary } from "./WorldErrorBoundary";
import styles from "./WorldMount.module.css";

declare global {
  interface Window {
    __mwReady?: boolean;
  }
}

export type LabOptions = {
  model: string;
  diorama: boolean;
  island?: { overview: boolean; atCabin: boolean; start?: TerrainPoint; initialYaw?: number; initialPitch?: number };
  terrain?: { overview: boolean; shore: boolean };
  view: number;
  grid: boolean;
  spin: boolean;
  perspective: boolean;
  atlasPreview: boolean;
  scaleOverride?: number;
  quality: QualityTier;
  inputPreview?: boolean;
  grade?: TimeOfDayPreset["lut"];
  jointPose?: CharacterJointPose;
  pose?: CharacterPoseName;
  poseFrame?: number;
};

const WorldCanvas = dynamic(() => import("./WorldCanvas").then((module) => module.WorldCanvas), {
  ssr: false,
});

function supportsWebGL2() {
  try {
    const context = document.createElement("canvas").getContext("webgl2");
    if (!context) return false;
    context.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}

export function WorldMount({ lab, cameraControls, touchControls }: {
  lab?: LabOptions; cameraControls?: ReactNode; touchControls?: ReactNode;
}) {
  const status = useWorldStore((state) => state.status);
  const progress = useWorldStore((state) => lab ? state.progress : 0);
  const previewName = lab?.island ? "island" : lab?.diorama ? "diorama" : lab?.terrain ? "terrain" : lab?.model;
  const home = !lab;

  useEffect(() => {
    window.__mwReady = false;
    if (home) {
      useWorldStore.setState({ view: 0, zoom: 0, exploreFar: false });
      useWorldStore.getState().setCameraMode(useSettingsStore.getState().preferredCamera);
    }
    useWorldStore.setState({ status: supportsWebGL2() ? "loading" : "unsupported", progress: 0 });

    return () => {
      window.__mwReady = false;
      useWorldStore.setState({ status: "idle", progress: 0 });
    };
  }, [home]);

  if (lab && status === "unsupported") return <p className={styles.notice}>WebGL2 is unavailable.</p>;
  if (lab && status === "failed") return <p className={styles.notice}>Could not preview {previewName}.</p>;
  if (status !== "loading" && status !== "ready") return null;

  return (
    <div className={styles.viewport}>
      <WorldErrorBoundary>
        <WorldCanvas lab={lab} />
      </WorldErrorBoundary>
      {status === "ready" && cameraControls && (
        <div className={styles.camera} role="group" aria-label="Island camera">{cameraControls}</div>
      )}
      {status === "ready" && touchControls}
      {lab && status === "loading" && (
        <p className={styles.loading} role="status">Loading {previewName}… {progress}%</p>
      )}
    </div>
  );
}
