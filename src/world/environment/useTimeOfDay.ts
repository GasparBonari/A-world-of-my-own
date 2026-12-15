import { useSyncExternalStore } from "react";
import { timeOfDayAt, useSettingsStore } from "../../state/settingsStore";
import type { TimeOfDayName } from "./timeOfDay";

// The clock is read each minute, so the island turns over within a minute of the hour.
function subscribeToClock(callback: () => void) {
  const timer = window.setInterval(callback, 60_000);
  return () => window.clearInterval(timer);
}

const currentHour = () => new Date().getHours();

/** The preset the Time of day setting shows now. */
export function useTimeOfDay(): TimeOfDayName {
  const setting = useSettingsStore((state) => state.timeOfDay);
  const hour = useSyncExternalStore(subscribeToClock, currentHour, () => 18);
  return setting === "clock" ? timeOfDayAt(hour) : setting;
}
