import { normalLightOutput } from "./post.glsl";
import { groves } from "../terrain/scatter";

export const worldFadeEnabled = "defined(USE_FOG) || defined(WORLD_CUTAWAY) || defined(WORLD_SCATTER)";
export const worldFadeVarying = /* glsl */ `varying float vWorldFade;\n`;
export const worldFadeAttribute = /* glsl */ `attribute float worldFade;\n`;
export const worldFadeVertex = /* glsl */ `vWorldFade = worldFade;`;
/** Smooth terrain slope and ridges, so ground types follow the landform rather than the flat-shaded triangles. */
export const worldTerrainAttribute = /* glsl */ `attribute float terrainUp;\nattribute float terrainRidge;\nattribute float terrainGrove;\n`;
export const worldFadeThreshold = /* glsl */ `
  float bayer2(vec2 bits) {
    return 2.0 * abs(bits.x - bits.y) + bits.y;
  }

  float visibilityThreshold(vec2 pixel) {
    vec2 low = mod(pixel, 2.0);
    vec2 high = mod(floor(pixel * 0.5), 2.0);
    return (4.0 * bayer2(low) + bayer2(high) + 0.5) / 16.0;
  }
`;
export const worldFadeDiscard = /* glsl */ `
  if (vWorldFade > visibilityThreshold(floor(gl_FragCoord.xy))) discard;
`;

export const worldVertexVaryings = /* glsl */ `
  varying vec2 vWorldTileUv;
  #ifdef WORLD_TERRAIN
    varying vec3 vWorldSurface;
    varying float vTerrainUp;
    varying float vTerrainRidge;
    varying float vTerrainGrove;
  #endif
  #ifdef WORLD_DUSTED
    varying float vWorldDustY;
  #endif
  #ifdef WORLD_SCATTER
    varying vec3 vScatterRoot;
  #endif
  #ifdef USE_FOG
    varying float vWorldFogY;
  #endif
  #if ${worldFadeEnabled}
    ${worldFadeVarying}
  #endif
`;

export const worldVertexUvs = /* glsl */ `
  #include <uv_vertex>
  vWorldTileUv = uv;
`;

export const worldFogVertex = /* glsl */ `
  #include <fog_vertex>
  #ifdef USE_FOG
    // Recover world height from the projected vertex, including instance and skin transforms.
    vWorldFogY = dot(mvPosition.xyz, viewMatrix[1].xyz) + cameraPosition.y;
  #endif
  #if ${worldFadeEnabled}
    ${worldFadeVertex}
  #endif
`;

export const worldProjectVertex = /* glsl */ `
  #include <project_vertex>
  #ifdef WORLD_TERRAIN
    vWorldSurface = (modelMatrix * vec4(transformed, 1.0)).xyz;
    vTerrainUp = terrainUp;
    vTerrainRidge = terrainRidge;
    vTerrainGrove = terrainGrove;
  #endif
  #ifdef WORLD_DUSTED
    vWorldDustY = (modelMatrix * vec4(transformed, 1.0)).y;
  #endif
  #ifdef WORLD_SCATTER
    vScatterRoot = (modelMatrix * instanceMatrix[3]).xyz;
  #endif
`;

const worldTerrainSampling = /* glsl */ `
  uniform vec2 worldBeachSouthness;
  uniform vec3 worldPeak;
  uniform vec2 worldSand;
  uniform vec2 worldGrass;
  uniform vec2 worldGrassShade;
  uniform vec2 worldForest;
  uniform vec2 worldCliff;
  uniform vec2 worldRock;
  uniform vec2 worldScree;
  uniform vec2 worldAlpine;
  uniform vec2 worldDirtPath;
  uniform vec2 worldSandPath;
  uniform vec2 worldDirtPathRim;
  uniform vec2 worldSandPathRim;

  // Limits on the smooth terrain up: sand and lowland, snow cover, cliff, and the mountain's risers.
  const float sandUp = 0.87;
  const float snowUp = 0.6;
  const float cliffUp = 0.84;
  const float riserUp = 0.6;
  // Where the mountain's ground starts: above it only risers are cliff, and broken slopes are scree.
  const float mountainFrom = 12.0;
  // The snow mantle: crests stronger than this ridge stay bare, and the bar rises with height above the line, so
  // near the summit the snow buries all but the sharpest ribs.
  const float crestRidge = 1.2;
  const float crestRise = 0.12;
  // Above this height over the line, the horn is a white cap: its own convexity would otherwise bare it.
  const float crestTop = 20.0;
  // Depth of the dithered band under the snow line.
  const float snowEdge = 2.5;
  // Flat shelves this far below the line hold patches of snow, fewer the lower they lie.
  const float shelfDepth = 9.0;
  const float shelfUp = 0.93;
  // Trails: a darker rim this far in from the edge, and bites of the ground beneath within the fray.
  const float pathRim = 0.42;
  const float pathFray = 0.2;
  // The scatter's grove mask (groves.grove), a little wider so the floor reaches the outer trunks, above the beach.
  const float groveFloor = ${(groves.grove - 0.05).toFixed(3)};
  const float groveFloorFrom = 5.0;

  float terrainHash(vec2 point) {
    vec3 hash = fract(vec3(point.xyx) * 0.1031);
    hash += dot(hash, hash.yzx + 33.33);
    return fract((hash.x + hash.y) * hash.z);
  }

  float terrainVariation(vec2 position) {
    vec2 grid = floor(position);
    vec2 t = smoothstep(vec2(0.0), vec2(1.0), fract(position));
    return mix(
      mix(terrainHash(grid), terrainHash(grid + vec2(1.0, 0.0)), t.x),
      mix(terrainHash(grid + vec2(0.0, 1.0)), terrainHash(grid + vec2(1.0, 1.0)), t.x), t.y
    );
  }

  // A 2 x 2 Bayer threshold on 2 x 2-texel blocks fixed in world space, so the snow edge never swims.
  float snowDither(vec2 position) {
    vec2 bits = mod(floor(position * worldCellSize * 0.5), 2.0);
    return (2.0 * abs(bits.x - bits.y) + bits.y + 0.5) / 4.0;
  }

  // One value per 2 x 2-texel block of ground, for pixel-scale breakup fixed in world space.
  float groundBlockHash(vec2 position) {
    return terrainHash(floor(position * worldCellSize * 0.5));
  }

  vec2 terrainCell(vec3 position, float up, float ridge, float grove, bool path, float inset, float variation, float far) {
    float height = position.y + (variation - 0.5) * 3.0;
    // The same variation that rags the height contours keeps slope edges from tracing even curves.
    up += (variation - 0.5) * 0.06;
    float southness = position.z / max(length(position.xz), 1.0);
    float beach = smoothstep(worldBeachSouthness.x, worldBeachSouthness.y, southness);
    bool sand = beach > 0.55 && position.y < 3.3 + (variation - 0.5) * 1.2 && up > sandUp;
    if (path) {
      // The worn centre keeps the trail tile; the rim is a shade darker, with a ragged inner edge.
      bool rim = inset < pathRim * (0.7 + 0.6 * groundBlockHash(position.xz));
      return sand ? (rim ? worldSandPathRim : worldSandPath) : (rim ? worldDirtPathRim : worldDirtPath);
    }
    if (sand) return worldSand;
    // Sampling the noise on a circle around the summit streaks the snow down the gullies without a seam.
    vec2 fromPeak = position.xz - worldPeak.xy;
    float radial = length(fromPeak);
    float streak = terrainVariation(fromPeak / max(radial, 1.0) * (7.0 + radial * 0.06) + 40.0);
    float snowLine = worldPeak.z - (streak - 0.5) * 10.0;
    float above = height - snowLine;
    float cover = clamp(above / snowEdge + 1.0, 0.0, 1.0);
    if (above < 0.0 && above > -shelfDepth && up > shelfUp) {
      float shelf = terrainVariation(position.xz / 5.0 + 71.0);
      cover = max(cover, clamp((shelf - 0.5 - 0.35 * -above / shelfDepth) * 5.0, 0.0, 1.0));
    }
    // Snow lies in the gullies and on the ledges. Ridge crests, and steep faces until high on the horn, stay rock.
    bool crest = above < crestTop && ridge > crestRidge + max(above, 0.0) * crestRise;
    bool face = up < snowUp && position.y < snowLine + 7.0;
    // Where a texel is below a pixel the dither would shimmer, so it fades to a plain edge like the tile detail.
    if (!crest && !face && cover > mix(snowDither(position.xz), 0.5, far)) return worldSnowTile;
    // Off the beach, steep faces and a wave-washed band at the waterline are rock. Grass runs to the cliff tops.
    bool mountain = height >= mountainFrom;
    if (up < (mountain ? riserUp : cliffUp) || position.y < 0.0 || (beach < 0.7 && height < 1.2)) return worldCliff;
    if (mountain) {
      if (up < cliffUp) return worldScree;
      // Only a thin fringe under the ragged snow line stays bare rock. Alpine turf runs up to it.
      if (height >= snowLine - 4.0) return worldRock;
      if (height >= worldPeak.z - 12.0) return worldAlpine;
    }
    // Forest floor under the groves, with a ragged edge in 2 x 2-texel blocks, and everywhere higher up.
    bool underGrove = height >= groveFloorFrom && grove > groveFloor + (groundBlockHash(position.xz) - 0.5) * 0.08;
    if (height >= 15.0 || underGrove) return worldForest;
    return worldGrass;
  }

  vec2 terrainTileUv(vec3 position, vec3 normal) {
    if (normal.y > 0.91) return position.xz;
    // The cliff tile's ledges follow the contour and its rows run downhill.
    vec3 u = normalize(cross(normal, vec3(0.0, 1.0, 0.0)));
    vec3 v = cross(normal, u);
    return vec2(dot(position, u), dot(position, v));
  }
`;

export const worldAtlasSampling = /* glsl */ `
  #include <map_pars_fragment>
  ${normalLightOutput}
  uniform float worldCellSize;
  uniform float worldAtlasSize;
  uniform float worldEmissiveRow;
  uniform float worldEmissiveBoost;
  uniform vec2 worldShadowCell;
  uniform vec2 worldWarmCell;
  // Snow ground: shaded toward the lilac swatch instead of a darker copy of itself.
  uniform vec2 worldSnowTile;
  uniform vec2 worldSnowShade;
  #ifdef USE_FOG
    uniform vec2 worldFogCell;
    uniform vec2 worldDeepWaterCell;
    uniform vec2 worldFogHeights;

  #endif
  #if ${worldFadeEnabled}
    ${worldFadeThreshold}
  #endif
  #if defined(USE_FOG) || defined(WORLD_TERRAIN) || defined(WORLD_SCATTER)
    uniform sampler2D worldTileAverages;

    float tileFootprint(vec2 tileUv) {
      vec2 footprint = fwidth(tileUv) * worldCellSize;
      return smoothstep(0.75, 2.1, max(footprint.x, footprint.y));
    }
  #endif
  #ifdef WORLD_TERRAIN
    ${worldTerrainSampling}
  #endif
  #ifdef WORLD_SCATTER
    uniform float worldSnowLine;
    uniform vec2 worldPineCell;
    uniform vec2 worldPineSnowCell;
    uniform vec2 worldRockCell;
  #endif
  #ifdef WORLD_DUSTED
    uniform float worldDustLine;
    uniform vec2 worldShinglesCell;
  #endif

  vec3 worldAtlasSample(vec2 cell, vec2 tileUv) {
    vec2 texel = floor(fract(tileUv) * worldCellSize) + 0.5;
    return texture2D(map, (cell * worldCellSize + texel) / worldAtlasSize).rgb;
  }
`;

export const worldSurfaceFragment = /* glsl */ `
  #if ${worldFadeEnabled}
    ${worldFadeDiscard}
  #endif
  #ifdef WORLD_TERRAIN
    vec3 terrainNormal = transformDirectionByInverseViewMatrix(normal, viewMatrix);
    // Sample at the atlas texel scale so irregular biome edges stay fixed in world space.
    vec2 ground = floor(vWorldSurface.xz * worldCellSize) / worldCellSize;
    float variation = terrainVariation(ground / 9.0);
    bool path = vWorldTileUv.x > 0.5;
    float far = tileFootprint(vWorldSurface.xz);
    // Trails fray into the ground beneath them in 2 x 2-texel bites, unless the bites would be below a pixel.
    if (path && vWorldTileUv.y < pathFray * (1.0 - far) * groundBlockHash(vWorldSurface.xz)) discard;
    vec2 cell = terrainCell(vWorldSurface, vTerrainUp, vTerrainRidge, vTerrainGrove, path, vWorldTileUv.y, variation, far);
    vec2 tileUv = terrainTileUv(vWorldSurface, terrainNormal);
  #else
    vec2 cell = floor(vMapUv + 0.5);
    vec2 tileUv = vWorldTileUv;
  #endif
  #ifdef WORLD_SCATTER
    // Snow settles on the upward faces of pines and rocks near the snow line. Each one's own threshold rags the line.
    float dustUp = transformDirectionByInverseViewMatrix(normal, viewMatrix).y;
    float dustLine = worldSnowLine - 11.0 + 6.0 * fract(sin(dot(floor(vScatterRoot.xz), vec2(12.9898, 78.233))) * 43758.5453);
    if (vScatterRoot.y > dustLine && dustUp > 0.4) {
      if (all(equal(cell, worldPineCell))) cell = worldPineSnowCell;
      else if (all(equal(cell, worldRockCell)) && dustUp > 0.85) cell = worldSnowTile;
    }
  #endif
  #ifdef WORLD_DUSTED
    // Roofs above the snow line carry snow.
    if (all(equal(cell, worldShinglesCell)) && vWorldDustY > worldDustLine
      && transformDirectionByInverseViewMatrix(normal, viewMatrix).y > 0.3) cell = worldSnowTile;
  #endif
  vec3 albedo = worldAtlasSample(cell, tileUv);
  #if defined(USE_FOG) || defined(WORLD_TERRAIN) || defined(WORLD_SCATTER)
    float detailFade = tileFootprint(tileUv);
    #ifdef USE_FOG
      // Measured from the fog start (24 m), which the arrival descent pushes out with the camera.
      detailFade = max(detailFade, smoothstep(18.0, 30.0, vFogDepth - fogNear + 24.0));
    #endif
    if (cell.y > worldEmissiveRow) {
      albedo = mix(albedo, texelFetch(worldTileAverages, ivec2(cell), 0).rgb, detailFade);
    }
  #endif
  #ifdef WORLD_TERRAIN
    if (all(equal(cell, worldGrass)) && variation < 0.50) {
      vec3 shadeTile = mix(worldAtlasSample(worldGrassShade, tileUv),
        texelFetch(worldTileAverages, ivec2(worldGrassShade), 0).rgb, detailFade);
      albedo = mix(albedo, shadeTile, 0.55 * (1.0 - smoothstep(0.18, 0.50, variation)));
    }
  #endif
  // Lambert accumulated light on a white surface. Undo its 1/pi to set
  // thresholds in units of irradiance, independent of the atlas colour.
  float light = PI * dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722));
  bool emissiveCell = cell.y == worldEmissiveRow;
  // Alpha 1 marks emissive pixels for the glow pass.
  worldNormalLight = vec4(normal * 0.5 + 0.5, emissiveCell ? 1.0 : clamp(light, 0.01, 0.99));
  if (emissiveCell) {
    outgoingLight = albedo * worldEmissiveBoost;
  } else {
    // Toon ramp (D30): the warm shadow colour blends into albedo, then the
    // brightest light lifts toward the warm sunlit swatch.
    vec3 shade = mix(albedo * 0.7, worldAtlasSample(worldShadowCell, vec2(0.0)), 0.2);
    // Snow shades lilac and lights pink, as in the reference.
    if (all(equal(cell, worldSnowTile))) shade = mix(shade, worldAtlasSample(worldSnowShade, vec2(0.0)), 0.75);
    outgoingLight = mix(shade, albedo, smoothstep(0.16, 0.74, light));
    vec3 warm = worldAtlasSample(worldWarmCell, vec2(0.0));
    outgoingLight = mix(outgoingLight, outgoingLight * warm * 1.12, smoothstep(0.78, 1.0, light) * 0.6);
  }

  #ifdef USE_FOG
    #ifdef FOG_EXP2
      float haze = 1.0 - exp(-pow(fogDensity * vFogDepth, 2.0));
    #else
      float haze = smoothstep(fogNear, fogFar, vFogDepth);
    #endif
    if (worldFogHeights.x < worldFogHeights.y) {
      haze *= 1.0 - smoothstep(worldFogHeights.x, worldFogHeights.y, vWorldFogY);
    }
    #ifdef WORLD_SCATTER
      // Distant canopies need to fade through to the sky when they rise above the terrain.
      if (smoothstep(0.92, 1.0, haze) > visibilityThreshold(floor(gl_FragCoord.xy))) discard;
    #endif
    float fogBand = floor(haze * 2.0 + 0.5) / 2.0;
    #if defined(WORLD_TERRAIN) || defined(WORLD_SCATTER)
      // Wide faces and canopies can cross a band in one view. Soften the borders of the half-haze band.
      fogBand = 0.5 * (smoothstep(0.08, 0.41, haze) + smoothstep(0.54, 1.0, haze));
    #endif
    // Avoid a full-width stripe at the horizon where the flat ocean meets the sky.
    if (all(equal(cell, worldDeepWaterCell))) fogBand = haze;
    if (fogBand > 0.0) {
      outgoingLight = mix(outgoingLight, worldAtlasSample(worldFogCell, vec2(0.0)), fogBand);
    }
    #if defined(WORLD_TERRAIN) || defined(WORLD_SCATTER)
      if (fogBand > 0.9) worldNormalLight = vec4(0.0);
    #else
      if (fogBand == 1.0) worldNormalLight = vec4(0.0);
    #endif
  #endif
  #include <opaque_fragment>
`;
