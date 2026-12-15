import type { ShaderMaterial } from "three";
import type { TimeOfDayPreset } from "../environment/timeOfDay";
import { atlasSampleUv, type Atlas } from "./atlas";

/** Points a material using `horizonColor` at a time of day's haze and distant sea. */
export function setHorizon(material: ShaderMaterial, atlas: Atlas, sky: TimeOfDayPreset["sky"]) {
  material.uniforms.horizonUv.value = atlasSampleUv(atlas, sky.bands[0]);
  material.uniforms.distantSeaUv.value = atlasSampleUv(atlas, sky.distantSea);
}
