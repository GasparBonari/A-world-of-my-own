import { DataTexture, FloatType, MeshLambertMaterial, RGBAFormat, Vector2 } from "three";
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
  const cellsPerRow = atlas.atlasSize / atlas.cellSize;
  const samples = new Float32Array(cellsPerRow * cellsPerRow * 4);
  for (const [name, average] of Object.entries(atlas.averages)) {
    const [column, row] = atlasCell(atlas, name);
    samples.set(average, (row * cellsPerRow + column) * 4);
  }
  const averages = new DataTexture(samples, cellsPerRow, cellsPerRow, RGBAFormat, FloatType);
  averages.needsUpdate = true;
  material.addEventListener("dispose", () => averages.dispose());
  const uniforms = {
    worldCellSize: { value: atlas.cellSize },
    worldAtlasSize: { value: atlas.atlasSize },
    worldTileAverages: { value: averages },
    worldEmissiveRow: { value: atlas.emissiveRow },
    worldShadowCell: { value: new Vector2(...atlasCell(atlas, options.shadowTint ?? "shadow_0")) },
    worldFogCell: { value: new Vector2(...atlasCell(atlas, options.swatch ?? "paper_2")) },
    worldDeepWaterCell: { value: new Vector2(...atlasCell(atlas, "water_0")) },
    worldFogHeights: { value: new Vector2(...(options.heights ?? [0, 0])) },
    worldEmissiveBoost: { value: options.emissiveBoost ?? 1 },
    worldWarmCell: { value: new Vector2(...atlasCell(atlas, "emissive_3")) },
  };

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = "#ifdef USE_FOG\nattribute float worldFade;\n#endif\n" + worldVertexVaryings + shader.vertexShader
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
