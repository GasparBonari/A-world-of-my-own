import type { Params } from "../lib/mw";
import type { ModelCategory } from "../../scripts/validateGlb";
import { bridgeDimensions } from "../../src/world/locations/bridgeGround";

type ModelEntry = {
  name: string;
  module: string;
  category: ModelCategory;
  params: Params;
};

const { deckHeights, ...bridgeParams } = bridgeDimensions;

export const manifest: readonly ModelEntry[] = [
  { name: "bench", module: "bench", category: "prop", params: {} },
  { name: "beach_gear", module: "beach_gear", category: "prop", params: {} },
  { name: "bridge", module: "bridge", category: "building", params: {
    ...bridgeParams, deckPoints: deckHeights.length,
    ...Object.fromEntries(deckHeights.map((height, index) => [`height${index}`, height])),
  } },
  { name: "cabin", module: "cabin", category: "building", params: {} },
  { name: "campervan", module: "campervan", category: "vehicle", params: {} },
  { name: "tent", module: "tent", category: "prop", params: {} },
  { name: "campfire", module: "campfire", category: "prop", params: {} },
  { name: "log_seat", module: "camp_gear", category: "prop", params: {} },
  { name: "camp_crates", module: "camp_gear", category: "prop", params: { kind: 1 } },
  { name: "desk", module: "desk", category: "furniture", params: {} },
  { name: "chair", module: "chair", category: "furniture", params: {} },
  { name: "computer", module: "computer", category: "small", params: {} },
  { name: "bookshelf", module: "bookshelf", category: "furniture", params: {} },
  { name: "notebook", module: "desk_items", category: "small", params: {} },
  { name: "documents", module: "desk_items", category: "small", params: { kind: 1 } },
  { name: "phone", module: "desk_items", category: "small", params: { kind: 2 } },
  { name: "wall_surfboards", module: "wall_surfboards", category: "prop", params: {} },
  { name: "world_map", module: "cabin_wall_art", category: "small", params: {} },
  { name: "photo_frames", module: "cabin_wall_art", category: "small", params: { photos: 1 } },
  { name: "rug", module: "rug", category: "decal", params: {} },
  { name: "lamp", module: "lamp", category: "small", params: {} },
  { name: "coffee_table", module: "cabin_tables", category: "furniture", params: {} },
  { name: "side_table", module: "cabin_tables", category: "furniture", params: { side: 1 } },
  { name: "armchair", module: "cabin_lounge", category: "furniture", params: {} },
  { name: "wood_stove", module: "cabin_lounge", category: "furniture", params: { kind: 1 } },
  { name: "suitcase", module: "cabin_lounge", category: "small", params: { kind: 2 } },
  { name: "tree_pine", module: "tree_pine", category: "vegetation", params: {} },
  { name: "tree_pine_spire", module: "tree_pine", category: "vegetation", params: { spire: 1, height: 7.8, seed: 26 } },
  { name: "tree_broadleaf", module: "tree_broadleaf", category: "vegetation", params: {} },
  { name: "tree_broadleaf_tall", module: "tree_broadleaf", category: "vegetation", params: { tall: 1, seed: 31 } },
  { name: "palm", module: "palm", category: "vegetation", params: {} },
  { name: "rock", module: "rock", category: "vegetation", params: {} },
  { name: "rock_round", module: "rock", category: "vegetation", params: { form: 1, seed: 12 } },
  { name: "rock_slab", module: "rock", category: "vegetation", params: { form: 2, seed: 19 } },
  { name: "grass_tuft", module: "grass_tuft", category: "vegetation", params: {} },
  { name: "reed_clump", module: "reed_clump", category: "vegetation", params: {} },
  { name: "rope_fence", module: "rope_fence", category: "prop", params: {} },
  { name: "porch_planter", module: "porch_planter", category: "small", params: {} },
  { name: "meadow_flowers", module: "meadow_flowers", category: "small", params: {} },
  { name: "bush", module: "bush", category: "vegetation", params: {} },
  { name: "bush_flowers_red", module: "bush", category: "vegetation", params: { flowers: 1, seed: 2 } },
  { name: "bush_flowers_gold", module: "bush", category: "vegetation", params: { flowers: 2, seed: 3 } },
  { name: "character", module: "character", category: "character", params: {} },
  { name: "cloud_bank", module: "cloud_bank", category: "prop", params: {} },
];
