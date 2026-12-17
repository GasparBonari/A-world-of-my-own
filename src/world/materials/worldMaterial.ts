import { DataTexture, FloatType, MeshLambertMaterial, RGBAFormat, Vector2, Vector3 } from "three";
import type { Swatch } from "../../../art/lib/mw/swatches";
import { atlasCell, type Atlas } from "./atlas";
import { addWindToVertexShader } from "./wind.glsl";
import {
  worldAtlasSampling, worldFadeAttribute, worldFadeEnabled, worldFogVertex, worldProjectVertex, worldSurfaceFragment,
  worldTerrainAttribute, worldVertexUvs, worldVertexVaryings,
} from "./worldMaterial.glsl";

type WorldMaterialOptions = {
  swatch?: Swatch;
  heights?: readonly [fullFog: number, clear: number];
  shadowTint?: Swatch;
  /** The time of day's sunlit lift (`emissive_3` at golden hour). */
  glint?: Swatch;
  emissiveBoost?: number;
  terrain?: { southness: readonly [number, number]; peak: readonly [x: number, z: number]; snowLine: number };
  scatterWind?: { value: number };
  /** Scatter only: pines and rocks near this height are dusted with snow. */
  snowLine?: number;
  /** Merged props: roofs above this height carry snow. */
  dustLine?: number;
  cutaway?: boolean;
};

const terrainCells = {
  worldSand: "tile_sand",
  worldGrass: "tile_grass",
  worldGrassShade: "tile_grass_shade",
  worldForest: "tile_forest_floor",
  worldCliff: "tile_cliff",
  worldRock: "tile_rock",
  worldScree: "tile_scree",
  worldAlpine: "tile_alpine_grass",
  worldDirtPath: "tile_path_dirt",
  worldSandPath: "tile_path_sand",
  worldDirtPathRim: "tile_path_dirt_rim",
  worldSandPathRim: "tile_path_sand_rim",
} as const;

const scatterCells = {
  worldPineCell: "tile_pine",
  worldPineSnowCell: "tile_pine_snow",
  worldRockCell: "tile_rock",
} as const;

export type WorldLighting = Pick<WorldMaterialOptions, "swatch" | "shadowTint" | "glint">;
type LightingUniforms = Record<"worldFogCell" | "worldShadowCell" | "worldWarmCell", { value: Vector2 }>;
const lightingUniforms = new WeakMap<MeshLambertMaterial, LightingUniforms>();

/** Retints a world material for another time of day without recompiling it. */
export function setWorldLighting(material: MeshLambertMaterial, atlas: Atlas, lighting: WorldLighting) {
  const uniforms = lightingUniforms.get(material);
  if (!uniforms) throw new Error("Not a world material");
  uniforms.worldFogCell.value.set(...atlasCell(atlas, lighting.swatch ?? "paper_2"));
  uniforms.worldShadowCell.value.set(...atlasCell(atlas, lighting.shadowTint ?? "shadow_0"));
  uniforms.worldWarmCell.value.set(...atlasCell(atlas, lighting.glint ?? "emissive_3"));
}

export function createWorldMaterial(atlas: Atlas, options: WorldMaterialOptions = {}) {
  const { terrain, scatterWind, cutaway, dustLine } = options;
  const material = new MeshLambertMaterial({
    name: "world", map: atlas.texture, toneMapped: false, flatShading: terrain !== undefined,
  });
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
    worldWarmCell: { value: new Vector2(...atlasCell(atlas, options.glint ?? "emissive_3")) },
    worldSnowTile: { value: new Vector2(...atlasCell(atlas, "tile_snow_ground")) },
    worldSnowShade: { value: new Vector2(...atlasCell(atlas, "snow_1")) },
  };
  lightingUniforms.set(material, uniforms);
  const terrainUniforms = terrain && {
    worldBeachSouthness: { value: new Vector2(...terrain.southness) },
    worldPeak: { value: new Vector3(...terrain.peak, terrain.snowLine) },
    ...Object.fromEntries(Object.entries(terrainCells).map(([uniform, tile]) =>
      [uniform, { value: new Vector2(...atlasCell(atlas, tile)) }],
    )),
  };
  const scatterUniforms = scatterWind && {
    worldSnowLine: { value: options.snowLine ?? 1e6 },
    ...Object.fromEntries(Object.entries(scatterCells).map(([uniform, tile]) =>
      [uniform, { value: new Vector2(...atlasCell(atlas, tile)) }],
    )),
  };
  const dustUniforms = dustLine !== undefined && {
    worldDustLine: { value: dustLine },
    worldShinglesCell: { value: new Vector2(...atlasCell(atlas, "tile_shingles")) },
  };
  const surface = terrain ? "TERRAIN" : scatterWind ? "SCATTER" : cutaway ? "CUTAWAY" : "";
  const surfaceDefine = (surface ? `#define WORLD_${surface}\n` : "") + (dustUniforms ? "#define WORLD_DUSTED\n" : "");

  material.customProgramCacheKey = () => `world${surface}${dustUniforms ? "Dusted" : ""}`;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms, terrainUniforms, scatterUniforms, dustUniforms);
    if (scatterWind) {
      shader.uniforms.worldWindTime = scatterWind;
      shader.vertexShader = addWindToVertexShader(shader.vertexShader);
    }
    shader.vertexShader = surfaceDefine + worldVertexVaryings
      + `#if ${worldFadeEnabled}\n${worldFadeAttribute}#endif\n`
      + `#ifdef WORLD_TERRAIN\n${worldTerrainAttribute}#endif\n` + shader.vertexShader
      .replace("#include <uv_vertex>", worldVertexUvs)
      .replace("#include <project_vertex>", worldProjectVertex)
      .replace("#include <fog_vertex>", worldFogVertex);
    shader.fragmentShader = surfaceDefine + worldVertexVaryings + shader.fragmentShader
      .replace("#include <map_pars_fragment>", worldAtlasSampling)
      .replace("#include <map_fragment>", "")
      .replace("#include <opaque_fragment>", worldSurfaceFragment)
      .replace("#include <fog_fragment>", "");
  };

  return material;
}
