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
  { name: "cabin", module: "cabin", category: "building", params: {} },
  { name: "tree_pine", module: "tree_pine", category: "vegetation", params: {} },
  { name: "tree_broadleaf", module: "tree_broadleaf", category: "vegetation", params: {} },
  { name: "palm", module: "palm", category: "vegetation", params: {} },
  { name: "rock", module: "rock", category: "vegetation", params: {} },
  { name: "rope_fence", module: "rope_fence", category: "prop", params: {} },
  { name: "porch_planter", module: "porch_planter", category: "small", params: {} },
  { name: "meadow_flowers", module: "meadow_flowers", category: "small", params: {} },
  { name: "bush", module: "bush", category: "vegetation", params: {} },
  { name: "bush_flowers_red", module: "bush", category: "vegetation", params: { flowers: 1, seed: 2 } },
  { name: "bush_flowers_gold", module: "bush", category: "vegetation", params: { flowers: 2, seed: 3 } },
  { name: "character_placeholder", module: "character_placeholder", category: "character", params: {} },
];
