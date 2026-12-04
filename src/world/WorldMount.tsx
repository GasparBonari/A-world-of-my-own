"use client";

import dynamic from "next/dynamic";
import { Component, useEffect, type ReactNode } from "react";
import { useWorldStore } from "../state/worldStore";
import type { QualityTier } from "./engine/quality";
import type { TimeOfDayPreset } from "./environment/timeOfDay";
import type { CharacterJointPose } from "./lab/characterJointPreview";
import type { CharacterPoseName } from "./player/poses";
import styles from "./WorldMount.module.css";

declare global {
  interface Window {
    __mwReady?: boolean;
  }
}

export type LabOptions = {
  model: string;
  diorama: boolean;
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

class WorldErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch() {
    window.__mwReady = false;
    useWorldStore.setState({ status: "failed", progress: 0 });
  }

  render() {
    return this.state.failed ? null : this.props.children;
  }
}

export function WorldMount({ lab }: { lab?: LabOptions }) {
  const status = useWorldStore((state) => state.status);
  const progress = useWorldStore((state) => lab ? state.progress : 0);
  const previewName = lab?.diorama ? "diorama" : lab?.terrain ? "terrain" : lab?.model;

  useEffect(() => {
    window.__mwReady = false;
    useWorldStore.setState({ status: supportsWebGL2() ? "loading" : "unsupported", progress: 0 });

    return () => {
      window.__mwReady = false;
      useWorldStore.setState({ status: "idle", progress: 0 });
    };
  }, []);

  if (lab && status === "unsupported") return <p className={styles.notice}>WebGL2 is unavailable.</p>;
  if (lab && status === "failed") return <p className={styles.notice}>Could not preview {previewName}.</p>;
  if (status !== "loading" && status !== "ready") return null;

  return (
    <div className={styles.viewport} data-lab={lab ? "" : undefined}>
      <WorldErrorBoundary>
        <WorldCanvas lab={lab} />
      </WorldErrorBoundary>
      {lab && status === "loading" && (
        <p className={styles.loading} role="status">Loading {previewName}… {progress}%</p>
      )}
    </div>
  );
}
