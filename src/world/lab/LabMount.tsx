"use client";

import { useSearchParams } from "next/navigation";
import { WorldMount } from "../WorldMount";

export function LabMount() {
  const searchParams = useSearchParams();
  const model = searchParams.get("model") ?? "bench";
  const scale = searchParams.get("scale");
  if (!/^[a-z0-9_]+$/.test(model)) return <p>Invalid model name.</p>;

  return (
    <WorldMount
      key={model}
      lab={{
        model,
        grid: searchParams.get("grid") === "1",
        spin: searchParams.get("spin") === "1",
        perspective: searchParams.get("cam") === "persp",
        atlasPreview: searchParams.get("atlas") === "1",
        scaleOverride: scale?.trim() ? Number(scale) : undefined,
      }}
    />
  );
}
