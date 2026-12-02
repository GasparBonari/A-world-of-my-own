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
];
