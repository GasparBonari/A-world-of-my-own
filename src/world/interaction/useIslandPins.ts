"use client";

import { useLayoutEffect, useMemo } from "react";
import { Vector3 } from "three";
import { useInteractionStore } from "../../state/interactionStore";
import { landmarkIds, useWorldStore } from "../../state/worldStore";
import { landmarks } from "../layout/world";
import type { HeightField } from "../terrain/heightField";
import { useSceneFrame } from "../engine/stage";

/** Publishes the overview pins in viewport percent (7d.1). The overview camera only moves on a resize. */
export function useIslandPins(field: HeightField) {
  const anchors = useMemo(() => landmarkIds.map((id) => {
    const [x, z, height] = landmarks[id].pin;
    return new Vector3(x, field.surfaceHeightAt(x, z) + height, z);
  }), [field]);
  const view = useMemo(() => new Vector3(), []);

  useLayoutEffect(() => () => useInteractionStore.setState({ pins: null }), []);
  useSceneFrame(({ camera }) => {
    const { pins } = useInteractionStore.getState();
    const { arrival, map } = useWorldStore.getState();
    if (arrival !== "overview" && map !== "open") {
      if (pins) useInteractionStore.setState({ pins: null });
      return;
    }
    const next = anchors.map((anchor, index) => {
      view.copy(anchor).project(camera);
      return { id: landmarkIds[index], x: (1 + view.x) * 50, y: (1 - view.y) * 50 };
    });
    if (!pins || next.some(({ x, y }, index) => Math.abs(x - pins[index].x) > 0.05 || Math.abs(y - pins[index].y) > 0.05)) {
      useInteractionStore.setState({ pins: next });
    }
  }, 2);
}
