"use client";

import { useEffect } from "react";
import { useSettingsStore } from "../../state/settingsStore";

/** Plays the island's sound while the visitor has Sound on. Nothing about it downloads before then (7d.10). */
export function Soundscape() {
  const on = useSettingsStore((state) => state.sound);

  useEffect(() => {
    if (!on) return;
    let live = true;
    let stop: (() => void) | undefined;
    void import("./soundEngine").then(({ startSound }) => {
      if (live) stop = startSound();
    });
    return () => {
      live = false;
      stop?.();
    };
  }, [on]);

  return null;
}
