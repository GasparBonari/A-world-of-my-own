import { MeshLambertMaterial, Vector2 } from "three";
import type { Swatch } from "../../../art/lib/mw/swatches";
import { atlasCell, type Atlas } from "./atlas";
import {
  worldAtlasSampling, worldFogVertex, worldSurfaceFragment, worldVertexUvs, worldVertexVaryings,
} from "./worldMaterial.glsl";

type WorldMaterialOptions = {
  swatch?: Swatch;
  heights?: readonly [fullFog: number, clear: number];
  shadowTint?: Swatch;
  emissiveBoost?: number;
};

export function createWorldMaterial(atlas: Atlas, options: WorldMaterialOptions = {}) {
  const material = new MeshLambertMaterial({ name: "world", map: atlas.texture, toneMapped: false });
  const uniforms = {
    worldCellSize: { value: atlas.cellSize },
    worldAtlasSize: { value: atlas.atlasSize },
    worldEmissiveRow: { value: atlas.emissiveRow },
    worldShadowCell: { value: new Vector2(...atlasCell(atlas, options.shadowTint ?? "shadow_0")) },
    worldFogCell: { value: new Vector2(...atlasCell(atlas, options.swatch ?? "paper_2")) },
    worldFogHeights: { value: new Vector2(...(options.heights ?? [0, 0])) },
    worldEmissiveBoost: { value: options.emissiveBoost ?? 1 },
    worldWarmCell: { value: new Vector2(...atlasCell(atlas, "emissive_3")) },
  };

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = worldVertexVaryings + shader.vertexShader
      .replace("#include <uv_vertex>", worldVertexUvs)
      .replace("#include <fog_vertex>", worldFogVertex);
    shader.fragmentShader = worldVertexVaryings + shader.fragmentShader
      .replace("#include <map_pars_fragment>", worldAtlasSampling)
      .replace("#include <map_fragment>", "")
      .replace("#include <opaque_fragment>", worldSurfaceFragment)
      .replace("#include <fog_fragment>", "");
  };

  return material;
}
