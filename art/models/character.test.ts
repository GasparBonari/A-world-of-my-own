import { describe, expect, it } from "vitest";
import type { ModelNode } from "../lib/mw";
import { build } from "./character";

function jointNames(node: ModelNode): string[] {
  return [...(node.name.startsWith("j_") ? [node.name] : []), ...node.children.flatMap(jointNames)];
}

describe("character outfits", () => {
  it("share one skeleton, so every clip drives every outfit", () => {
    const explore = jointNames(build());
    expect(explore).toHaveLength(16);
    expect(jointNames(build({ snow: 1 }))).toEqual(explore);
    expect(jointNames(build({ surf: 1 }))).toEqual(explore);
  });
});
