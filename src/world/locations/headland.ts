import type { Group } from "three";
import { headland } from "../layout/world";
import type { HeightField } from "../terrain/heightField";
import { prepareSite } from "./site";

const solid = new Set(["lighthouse", "keeper_house"]);

export function prepareHeadland(scenes: ReadonlyMap<string, Group>, field: HeightField) {
  const site = prepareSite(headland.props, scenes, field, solid);
  return {
    models: site.models,
    colliders: site.colliders,
    cameraBounds: site.cameraBounds,
    lamp: site.anchor("lighthouse", "fx_lamp"),
    chimney: site.anchor("keeper_house", "fx_chimney"),
  };
}
