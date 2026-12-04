import type { Params } from "../lib/mw";
import type { ModelCategory } from "../../scripts/validateGlb";

type ModelEntry = {
  name: string;
  module: string;
  category: ModelCategory;
  params: Params;
};

export const manifest: readonly ModelEntry[] = [
  { name: "bench", module: "bench", category: "prop", params: {} },
  { name: "beach_gear", module: "beach_gear", category: "prop", params: {} },
  { name: "cabin", module: "cabin", category: "building", params: {} },
  { name: "tree_pine", module: "tree_pine", category: "vegetation", params: {} },
  { name: "tree_pine_spire", module: "tree_pine", category: "vegetation", params: { spire: 1, height: 7.8, seed: 26 } },
  { name: "tree_broadleaf", module: "tree_broadleaf", category: "vegetation", params: {} },
  { name: "tree_broadleaf_tall", module: "tree_broadleaf", category: "vegetation", params: { tall: 1, seed: 31 } },
  { name: "palm", module: "palm", category: "vegetation", params: {} },
  { name: "rock", module: "rock", category: "vegetation", params: {} },
  { name: "rock_round", module: "rock", category: "vegetation", params: { form: 1, seed: 12 } },
  { name: "rock_slab", module: "rock", category: "vegetation", params: { form: 2, seed: 19 } },
  { name: "grass_tuft", module: "grass_tuft", category: "vegetation", params: {} },
  { name: "rope_fence", module: "rope_fence", category: "prop", params: {} },
  { name: "porch_planter", module: "porch_planter", category: "small", params: {} },
  { name: "meadow_flowers", module: "meadow_flowers", category: "small", params: {} },
  { name: "bush", module: "bush", category: "vegetation", params: {} },
  { name: "bush_flowers_red", module: "bush", category: "vegetation", params: { flowers: 1, seed: 2 } },
  { name: "bush_flowers_gold", module: "bush", category: "vegetation", params: { flowers: 2, seed: 3 } },
  { name: "character", module: "character", category: "character", params: {} },
  { name: "cloud_bank", module: "cloud_bank", category: "prop", params: {} },
];
