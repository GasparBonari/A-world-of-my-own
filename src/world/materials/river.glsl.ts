import { horizonColor } from "./horizon.glsl";
import { normalLightOutput } from "./post.glsl";
import { terrainFloor, waterNoise } from "./water.glsl";

export const riverVertexShader = /* glsl */ `
  #include <fog_pars_vertex>
  attribute vec3 riverFlow;
  varying vec3 vSurface;
  varying vec3 vViewPoint;
  varying vec3 vFlow;

  void main() {
    vec3 surface = (modelMatrix * vec4(position, 1.0)).xyz;
    vSurface = surface;
    vFlow = riverFlow;
    vec4 mvPosition = viewMatrix * vec4(surface, 1.0);
    vViewPoint = mvPosition.xyz;
    #include <fog_vertex>
    gl_Position = projectionMatrix * mvPosition;
  }
`;

export const riverFragmentShader = /* glsl */ `
  #include <fog_pars_fragment>
  uniform sampler2D atlasTexture;
  uniform vec2 swatchUv[6];
  ${horizonColor}
  ${terrainFloor}
  ${waterNoise}
  uniform float texelsPerMetre;
  uniform float waterTime;
  varying vec3 vSurface;
  varying vec3 vViewPoint;
  varying vec3 vFlow;
  layout(location = 0) out vec4 waterColor;
  ${normalLightOutput}

  const int softFoam = 4;
  const int brightFoam = 5;

  vec3 swatch(int index) {
    return texture(atlasTexture, swatchUv[index]).rgb;
  }

  // Snap to two-texel blocks at game scale so the pattern moves in whole pixels.
  vec2 pixelBlock(vec2 point, float footprint) {
    float blockSize = 2.0 / texelsPerMetre;
    vec2 snapped = (floor(point / blockSize) + 0.5) * blockSize;
    return mix(snapped, point, smoothstep(blockSize, 2.0 * blockSize, footprint));
  }

  void main() {
    vec3 normal = normalize(cross(dFdx(vViewPoint), dFdy(vViewPoint)));
    float level = abs(normalize(cross(dFdx(vSurface), dFdy(vSurface))).y);
    vec2 span = fwidth(vSurface.xz);
    float footprint = max(span.x, max(span.y, fwidth(vSurface.y)));
    float speed = length(vFlow.xy);
    vec2 downstream = speed > 0.0 ? vFlow.xy / speed : vec2(0.0, 1.0);
    vec2 across = vec2(-downstream.y, downstream.x);
    vec3 color;

    if (level < 0.45) {
      // Falling water: vertical streaks that run down the sheet.
      vec2 sheet = pixelBlock(vec2(dot(vSurface.xz, across), vSurface.y), footprint);
      float streak = waterNoise(vec2(sheet.x * 1.7, (sheet.y + waterTime * 3.2) * 0.45));
      float spray = waterNoise(vec2(sheet.x * 0.6 + 7.0, (sheet.y + waterTime * 2.1) * 0.2));
      color = swatch(streak > 0.58 ? brightFoam : streak + spray * 0.35 > 0.55 ? softFoam : 3);
    } else {
      vec2 bed = seaFloor(vSurface.xz);
      float depth = max(0.0, vSurface.y - bed.x);
      vec2 point = pixelBlock(vSurface.xz, footprint);
      vec2 local = vec2(dot(point, downstream), dot(point, across));
      float variation = waterNoise(point * 0.35) - 0.5;
      float bandDepth = depth + 0.18 * variation;
      // Keep thresholds clear of the ford depth so its flat bed holds one band.
      color = swatch(bandDepth < 0.45 ? 3 : bandDepth < 0.8 ? 2 : 1);

      #ifdef RIVER_DETAIL
        // Long ripples drift downstream. They fade once a block is smaller than a pixel.
        float ripple = waterNoise(vec2((local.x - waterTime * speed) * 0.45, local.y * 3.2));
        float rippleFade = 1.0 - smoothstep(0.3, 0.9, footprint);
        if (ripple > 0.84) color = mix(color, swatch(softFoam), 0.6 * rippleFade);

        // A thin broken line where the water meets each bank.
        float bank = depth / max(bed.y, 0.2);
        float edge = 0.16 + 0.22 * waterNoise((local + vec2(-waterTime * speed * 0.5, 0.0)) * 0.9);
        if (bank < edge) color = swatch(bank < edge * 0.5 ? brightFoam : softFoam);

        // White water boils outward from the foot of the waterfall.
        if (vFlow.z > 0.0) {
          float boil = waterNoise((point - downstream * waterTime * 1.3) * 0.85 + vec2(3.1, 0.0));
          float threshold = 0.8 * vFlow.z;
          if (boil < threshold) color = swatch(boil < threshold * 0.55 ? brightFoam : softFoam);
        }
      #endif
    }

    float haze = 0.0;
    #ifdef USE_FOG
      vec3 ray = vSurface - cameraPosition;
      float distanceToWater = length(ray);
      #ifdef FOG_EXP2
        haze = 1.0 - exp(-pow(fogDensity * distanceToWater, 2.0));
      #else
        haze = smoothstep(fogNear, fogFar * 1.65, distanceToWater);
      #endif
      color = mix(color, horizonSea(atlasTexture, -ray.y / distanceToWater), haze);
    #endif
    waterColor = linearToOutputTexel(vec4(color, 1.0));
    worldNormalLight = haze < 0.5 ? vec4(normal * 0.5 + 0.5, 0.5) : vec4(0.0);
  }
`;
