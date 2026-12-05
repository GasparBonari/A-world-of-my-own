import { normalLightOutput, skipOutlineOutput } from "./post.glsl";
import { worldFadeThreshold } from "./worldMaterial.glsl";

export const ambientSpriteVertex = /* glsl */ `
  attribute vec2 spriteData;
  varying vec2 spriteUv;
  varying vec2 sprite;
  varying float distanceFade;

  void main() {
    vec4 center = modelViewMatrix * instanceMatrix[3];
    center.xy += position.xy * vec2(instanceMatrix[0].x, instanceMatrix[1].y);
    gl_Position = projectionMatrix * center;
    spriteUv = uv;
    sprite = spriteData;
    distanceFade = 1.0 - smoothstep(25.0, 55.0, -center.z);
    if (projectionMatrix[3][3] == 1.0) distanceFade = 1.0;
  }
`;

export const ambientSpriteFragment = /* glsl */ `
  uniform sampler2D atlasTexture;
  uniform vec2 spriteSwatches[7];
  varying vec2 spriteUv;
  varying vec2 sprite;
  varying float distanceFade;
  layout(location = 0) out vec4 spriteColor;
  ${normalLightOutput}
  ${worldFadeThreshold}

  void main() {
    // Sample a 16-texel sprite grid so both camera modes keep the stepped edges.
    vec2 p = (floor(spriteUv * 16.0) + 0.5) / 8.0 - 1.0;
    int shade;
    float opacity = distanceFade;
    // Kind 0 is smoke and kind 2 is spray: the same puff in foam shades.
    if (sprite.x != 1.0) {
      float lobe = min(length((p + vec2(0.3, 0.13)) * vec2(1.05, 1.35)),
        length((p - vec2(0.29, 0.16)) * vec2(1.0, 1.17)));
      if (lobe > 0.69 || length(p) > 0.97) discard;
      opacity *= sprite.y * (1.0 - 0.27 * smoothstep(0.42, 0.69, lobe));
      shade = int(p.y + 0.24 * p.x > -0.28) + (sprite.x == 2.0 ? 5 : 0);
    } else {
      float wingX = abs(p.x) / sprite.y;
      float upper = abs(p.y - 0.34 * wingX - 0.15) + 0.61 * abs(wingX - 0.52);
      float lower = abs(p.y + 0.22 * wingX + 0.12) + 0.95 * abs(wingX - 0.36);
      if (min(upper, lower) > 0.39) discard;
      shade = abs(p.x) < 0.125 ? 4 : upper < 0.26 ? 2 : 3;
    }
    if (opacity <= visibilityThreshold(floor(gl_FragCoord.xy))) discard;
    spriteColor = linearToOutputTexel(vec4(texture(atlasTexture, spriteSwatches[shade]).rgb, 1.0));
    ${skipOutlineOutput}
  }
`;
