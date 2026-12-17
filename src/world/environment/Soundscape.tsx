"use client";

import { useEffect } from "react";
import type { Vector3 } from "three";
import { useSettingsStore } from "../../state/settingsStore";
import { registeredWeather } from "./weather";

const rain = () => registeredWeather()?.rain ?? 0;

/** Plays the island's sound while the visitor has Sound on. Nothing about it downloads before then (7d.10). */
export function Soundscape({ campfire }: { campfire?: Vector3 }) {
  const on = useSettingsStore((state) => state.sound);

  useEffect(() => {
    if (!on) return;
    let live = true;
    let stop: (() => void) | undefined;
    void import("./soundEngine").then(({ startSound }) => {
      if (live) stop = startSound({ campfire, rain });
    });
    return () => {
      live = false;
      stop?.();
    };
  }, [campfire, on]);

  return null;
}
