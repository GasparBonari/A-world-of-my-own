import type { TravelEntry } from "../../content/types";

/** Match the equirectangular, one-degree-per-unit Natural Earth SVG. */
export function projectTravelPin({ latitude, longitude }: TravelEntry["coordinates"]) {
  return { x: 180 + longitude, y: 90 - latitude };
}
