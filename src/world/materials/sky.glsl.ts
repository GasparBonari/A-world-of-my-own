import { horizonColor } from "./horizon.glsl";
import { normalLightOutput, starMarker } from "./post.glsl";

export const skyVertexShader = /* glsl */ `
  varying vec3 vDirection;
  #ifdef SKY_CLOUDS
    attribute vec2 uv1;
    varying vec2 vSwatch;
  #endif

  void main() {
    #ifdef SKY_CLOUDS
      vSwatch = uv1;
      vDirection = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz;
    #else
      vDirection = position;
    #endif
    // Keep the dome centred on the camera while retaining world-aligned bearings.
    vec4 clip = projectionMatrix * vec4(mat3(viewMatrix) * vDirection, 1.0);
    #ifdef SKY_CLOUDS
      // The cloud lobes depth-test against each other in a narrow range at the sky's depth.
      clip.z = clip.w * (0.99988 + 0.00011 * length(vDirection) / 140.0);
    #else
      clip.z = clip.w;
    #endif
    gl_Position = clip;
  }
`;

export const skyFragmentShader = /* glsl */ `
  uniform sampler2D atlasTexture;
  varying vec3 vDirection;
  #ifdef SKY_CLOUDS
    uniform float atlasCellScale;
    // The time of day's ramp stands in for cloud_0–cloud_3.
    uniform vec2 cloudBase;
    uniform vec2 cloudRamp[4];
    varying vec2 vSwatch;
  #else
    uniform vec2 skyBands[4];
    // Night (10.3): the share of sky cells holding a star, 0 for none, and their two shades.
    uniform float starDensity;
    uniform vec2 starUv[2];
    ${horizonColor}

    float starHash(vec2 cell) {
      return fract(sin(dot(cell, vec2(12.9898, 78.233))) * 43758.5453);
    }

    // One star at most per cell of a grid about 1.2° across, lit on the single buffer pixel over its point.
    float star(vec3 direction, float elevation) {
      float azimuth = atan(direction.z, direction.x) * cos(asin(elevation));
      vec2 coords = vec2(azimuth, asin(elevation)) / 0.021;
      vec2 cell = floor(coords);
      float chance = starHash(cell);
      // Fewer stars low in the haze.
      if (chance >= starDensity * smoothstep(0.03, 0.2, elevation)) return 0.0;
      vec2 point = cell + 0.2 + 0.6 * vec2(starHash(cell + 17.1), starHash(cell + 31.7));
      vec2 footprint = fwidth(coords);
      // The azimuth wraps behind the camera; skip the seam.
      if (footprint.x > 1.0) return 0.0;
      return all(lessThan(abs(coords - point), footprint * 0.5)) ? 1.0 + step(0.5, chance / starDensity) : 0.0;
    }

    float bayer2(vec2 bits) {
      return 2.0 * bits.x + 3.0 * bits.y - 4.0 * bits.x * bits.y;
    }

    float skyDither(vec2 pixel) {
      return (4.0 * bayer2(mod(pixel, 2.0)) + bayer2(mod(floor(pixel * 0.5), 2.0)) + 0.5) / 16.0;
    }
  #endif
  layout(location = 0) out vec4 skyColor;
  ${normalLightOutput}

  void main() {
    float elevation = normalize(vDirection).y;
    #ifdef SKY_CLOUDS
      vec2 cell = floor(vSwatch + 0.5);
      int shade = clamp(int(cell.x - cloudBase.x), 0, 3);
      vec3 color = cell.y == cloudBase.y ? texture(atlasTexture, cloudRamp[shade]).rgb
        : texture(atlasTexture, (cell + 0.5) * atlasCellScale).rgb;
    #else
      vec3 color;
      if (elevation < 0.0) {
        color = horizonSea(atlasTexture, -elevation);
      } else {
        float shade = 3.0 * smoothstep(0.01, 0.53, pow(elevation, 0.65));
        float steps = shade * 5.0;
        shade = (floor(steps) + step(skyDither(floor(gl_FragCoord.xy)), fract(steps))) / 5.0;
        int band = min(2, int(shade));
        color = mix(texture(atlasTexture, skyBands[band]).rgb,
          texture(atlasTexture, skyBands[band + 1]).rgb, shade - float(band));
      }
      float lit = starDensity > 0.0 && elevation > 0.0 ? star(normalize(vDirection), elevation) : 0.0;
      if (lit > 0.0) color = texture(atlasTexture, starUv[int(lit) - 1]).rgb;
    #endif
    skyColor = linearToOutputTexel(vec4(color, 1.0));
    // Background marker lets foreground outlines cross the sky without inking clouds. Stars keep their own.
    worldNormalLight = vec4(1.0, 0.0, 0.0, 0.0);
    #ifndef SKY_CLOUDS
      if (lit > 0.0) worldNormalLight = ${starMarker};
    #endif
  }
`;
