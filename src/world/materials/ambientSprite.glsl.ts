import { normalLightOutput, skipOutlineOutput } from "./post.glsl";
import { worldFadeThreshold } from "./worldMaterial.glsl";

export const ambientSpriteVertex = /* glsl */ `
  attribute vec2 spriteData;
  varying vec2 spriteUv;
  varying vec2 sprite;
  varying float distanceFade;

  void main() {
    vec4 center;
    // Kind 4, the lighthouse beam, is a quad fixed in the world; everything else is a billboard.
    if (spriteData.x == 4.0) {
      center = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    } else {
      center = modelViewMatrix * instanceMatrix[3];
      center.xy += position.xy * vec2(instanceMatrix[0].x, instanceMatrix[1].y);
    }
    gl_Position = projectionMatrix * center;
    spriteUv = uv;
    sprite = spriteData;
    distanceFade = 1.0 - smoothstep(25.0, 55.0, -center.z);
    // Snow off the summit is seen from the lower slopes.
    if (spriteData.x == 5.0) distanceFade = 1.0 - smoothstep(70.0, 130.0, -center.z);
    // The beam is a landmark seen from across the island.
    if (projectionMatrix[3][3] == 1.0 || spriteData.x == 4.0) distanceFade = 1.0;
  }
`;

export const ambientSpriteFragment = /* glsl */ `
  uniform sampler2D atlasTexture;
  uniform vec2 spriteSwatches[15];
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
    bool flame = sprite.x == 3.0;
    bool beam = sprite.x == 4.0;
    // Kind 0 is smoke, kind 2 spray and kind 5 a snow wisp: the same puff in foam or snow shades.
    if (sprite.x == 0.0 || sprite.x == 2.0 || sprite.x == 5.0) {
      float lobe = min(length((p + vec2(0.3, 0.13)) * vec2(1.05, 1.35)),
        length((p - vec2(0.29, 0.16)) * vec2(1.0, 1.17)));
      if (lobe > 0.69 || length(p) > 0.97) discard;
      opacity *= sprite.y * (1.0 - 0.27 * smoothstep(0.42, 0.69, lobe));
      int lit = int(p.y + 0.24 * p.x > -0.28);
      shade = sprite.x == 5.0 ? 12 + 2 * lit : lit + (sprite.x == 2.0 ? 5 : 0);
    } else if (sprite.x == 6.0) {
      // A snowflake: a small diamond, pink on top and pale below.
      if (abs(p.x) + abs(p.y) > 0.8) discard;
      shade = p.y > 0.0 ? 14 : 13;
    } else if (beam) {
      // A wedge widening away from the lamp at the quad's left edge, on a finer grid along its length.
      vec2 q = (floor(spriteUv * vec2(48.0, 12.0)) + 0.5) / vec2(24.0, 6.0) - 1.0;
      float along = q.x * 0.5 + 0.5;
      float across = abs(q.y) / (0.2 + 0.8 * along);
      if (across > 1.0) discard;
      opacity = sprite.y * (1.0 - along) * (1.0 - 0.45 * across);
      shade = across < 0.4 && along < 0.55 ? 11 : 10;
    } else if (flame) {
      // A tongue that narrows to a swaying tip; sprite.y picks one of six stepped shapes.
      float h = p.y * 0.5 + 0.5;
      float sway = sin(h * 3.4 + sprite.y * 1.05) * 0.22 * h;
      float x = abs(p.x - sway);
      float width = 0.86 * pow(1.0 - h, 0.75) * sqrt(clamp(h / 0.2, 0.0, 1.0));
      if (x > width) discard;
      float heat = 0.8 * x / max(width, 0.01) + 0.62 * h;
      shade = heat < 0.42 ? 11 : heat < 0.66 ? 10 : heat < 0.86 ? 9 : heat < 1.04 ? 8 : 7;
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
    // Flames are a light source: alpha 1 marks them for the glow pass, facing the camera.
    if (flame) worldNormalLight = vec4(normalize(vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2])) * 0.5 + 0.5, 1.0);
  }
`;
