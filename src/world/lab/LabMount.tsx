"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { isQualityTier, type QualityTier } from "../engine/quality";
import { WorldMount } from "../WorldMount";
import styles from "./DebugOverlay.module.css";

export function LabMount() {
  const searchParams = useSearchParams();
  const [selectedQuality, setSelectedQuality] = useState<QualityTier>();
  const model = searchParams.get("model") ?? "bench";
  const scale = searchParams.get("scale");
  const requestedQuality = searchParams.get("quality");
  const quality = selectedQuality ?? (isQualityTier(requestedQuality) ? requestedQuality : "medium");
  if (!/^[a-z0-9_]+$/.test(model)) return <p>Invalid model name.</p>;

  return (
    <>
      <WorldMount
        key={model}
        lab={{
          model,
          grid: searchParams.get("grid") === "1",
          spin: searchParams.get("spin") === "1",
          perspective: searchParams.get("cam") === "persp",
          atlasPreview: searchParams.get("atlas") === "1",
          scaleOverride: scale?.trim() ? Number(scale) : undefined,
          quality,
          grade: searchParams.get("lut") === "identity" ? "identity" : undefined,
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
    </>
  );
}
