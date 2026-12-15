import { normalLightOutput, skipOutlineOutput } from "./post.glsl";
import { worldFadeThreshold } from "./worldMaterial.glsl";

export const ambientSpriteVertex = /* glsl */ `
  attribute vec2 spriteData;
  varying vec2 spriteUv;
  flat varying vec2 sprite;
  varying float distanceFade;

  void main() {
    vec4 center;
    // Kind 4, the lighthouse beam, and kind 15, a footprint, are quads fixed in the world; the rest are billboards.
    if (spriteData.x == 4.0 || spriteData.x == 15.0) {
      center = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
    } else {
      center = modelViewMatrix * instanceMatrix[3];
      vec2 size = vec2(instanceMatrix[0].x, instanceMatrix[1].y);
      if (spriteData.x == 5.0) {
        // A summit cloud is drawn 10 m nearer along its view ray, at the same size on screen, so the slopes of the
        // narrow horn behind it don't cut through the flat sprite from any side.
        float depth = -center.z;
        float pull = min(10.0, depth * 0.5);
        if (projectionMatrix[3][3] == 1.0) {
          center.z += pull;
        } else {
          center.xyz *= (depth - pull) / depth;
          size *= (depth - pull) / depth;
        }
      }
      // Keep isolated flakes near pixel size in the wide diorama.
      if (spriteData.x == 6.0 && projectionMatrix[3][3] == 1.0) size = max(size, vec2(0.005 / projectionMatrix[0][0]));
      // Raindrops stay about a pixel wide, however near or far they fall.
      if (spriteData.x == 16.0) {
        float pixel = projectionMatrix[3][3] == 1.0 ? 1.0 : -center.z;
        size.x = clamp(size.x, 0.003 * pixel / projectionMatrix[0][0], 0.005 * pixel / projectionMatrix[0][0]);
      }
      center.xy += position.xy * size;
    }
    gl_Position = projectionMatrix * center;
    spriteUv = uv;
    sprite = spriteData;
    distanceFade = 1.0 - smoothstep(25.0, 55.0, -center.z);
    // Birds in the sky are seen from far below.
    if (spriteData.x == 7.0 || spriteData.x == 8.0) distanceFade = 1.0 - smoothstep(70.0, 130.0, -center.z);
    // Rain right at the lens would streak across the whole view.
    if (spriteData.x == 16.0) distanceFade *= smoothstep(2.0, 4.0, -center.z);
    // The beam and the summit's clouds belong to landmarks seen from across the island.
    if (projectionMatrix[3][3] == 1.0 || spriteData.x == 4.0 || spriteData.x == 5.0) distanceFade = 1.0;
  }
`;

export const ambientSpriteFragment = /* glsl */ `
  uniform sampler2D atlasTexture;
  uniform vec2 spriteSwatches[28];
  varying vec2 spriteUv;
  flat varying vec2 sprite;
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
    // Kind 0 is smoke, kind 2 spray and kind 14 footstep dust: the same puff in foam or earth shades.
    if (sprite.x == 0.0 || sprite.x == 2.0 || sprite.x == 14.0) {
      float lobe = min(length((p + vec2(0.3, 0.13)) * vec2(1.05, 1.35)),
        length((p - vec2(0.29, 0.16)) * vec2(1.0, 1.17)));
      if (lobe > 0.69 || length(p) > 0.97) discard;
      opacity *= sprite.y * (1.0 - 0.27 * smoothstep(0.42, 0.69, lobe));
      int lit = int(p.y + 0.24 * p.x > -0.28);
      shade = lit + (sprite.x == 2.0 ? 5 : sprite.x == 14.0 ? 23 : 0);
    } else if (sprite.x == 15.0) {
      // A footprint, wider at the toe than the heel, pressed into the sand in its darkest shade.
      if (length(vec2(p.x * (1.2 - 0.3 * p.y), p.y)) > 0.9) discard;
      opacity *= sprite.y;
      shade = 25;
    } else if (sprite.x == 5.0) {
      // A summit cloud: flat-bottomed with rounded ends, lobes heaped on top, on a grid of near-square cells. The
      // whole part of sprite.y mirrors or shifts the lobes; its fraction is the opacity.
      vec2 q = (floor(spriteUv * vec2(40.0, 12.0)) + 0.5) / vec2(20.0, 6.0) - 1.0;
      float variant = floor(sprite.y);
      if (variant == 1.0) q.x = -q.x;
      if (variant == 2.0) q.x = q.x * 1.15 + 0.12;
      const vec4 lobes[5] = vec4[5](vec4(-0.62, -0.35, 0.36, 0.55), vec4(-0.18, -0.1, 0.38, 1.0),
        vec4(0.3, -0.3, 0.34, 0.75), vec4(0.7, -0.5, 0.28, 0.45), vec4(-0.9, -0.6, 0.14, 0.3));
      float top = -2.0;
      for (int i = 0; i < 5; i++) {
        float dx = (q.x - lobes[i].x) / lobes[i].z;
        if (abs(dx) < 1.0) top = max(top, lobes[i].y + lobes[i].w * sqrt(1.0 - dx * dx));
      }
      float bottom = -0.8 + 0.7 * pow(abs(q.x), 8.0);
      if (q.y > top || q.y < bottom) discard;
      opacity *= fract(sprite.y);
      // Gold-lit tops leaning toward the sun's side and rose bellies, as on the sky's cloud banks.
      shade = q.y > top - 0.26 + 0.1 * q.x ? 21 : q.y < bottom + 0.28 ? 12 : 20;
    } else if (sprite.x == 16.0) {
      // A raindrop: a streak with a bright head, its tail thinning out above on the dither.
      float h = p.y * 0.5 + 0.5;
      opacity *= 0.85 - 0.6 * h;
      shade = h < 0.3 ? 27 : 26;
    } else if (sprite.x == 6.0) {
      // A snowflake: a small diamond, pale on top with a lilac belly so it shows against the snow.
      if (abs(p.x) + abs(p.y) > 0.8) discard;
      shade = p.y > 0.0 ? 14 : 22;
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
    } else if (sprite.x == 7.0 || sprite.x == 8.0) {
      // A bird: wings from the body out to tips raised by sprite.y, with a gull's crook at the wrist.
      float ax = abs(p.x);
      float wing = sprite.y * 0.6 * ax + 0.45 * sin(ax * 3.1416) * (1.0 - ax) - 0.15;
      bool body = length(p * vec2(1.0, 1.6)) < 0.24;
      if (!body && (ax > 0.95 || abs(p.y - wing) > 0.24 * (1.0 - ax) + 0.08)) discard;
      shade = ax > 0.74 ? 17 : sprite.x == 8.0 ? 18 : p.y < wing - 0.06 ? 16 : 15;
    } else if (sprite.x == 9.0) {
      // A leaping fish, nose up as it rises and down as it dives (sprite.y − 1 is the leap's phase).
      float tilt = (0.5 - (sprite.y - 1.0)) * 1.6;
      vec2 q = mat2(cos(tilt), -sin(tilt), sin(tilt), cos(tilt)) * p;
      bool tail = q.x < -0.4 && q.x > -0.85 && abs(q.y) < (-q.x - 0.4) * 0.9;
      if (!tail && length(q * vec2(1.0, 2.2)) > 0.62) discard;
      shade = q.y > -0.02 ? 19 : 6;
    } else if (sprite.x == 10.0 || sprite.x == 13.0) {
      // A firefly's glowing dot in a fainter halo, or a square spark cooling from gold to orange.
      bool firefly = sprite.x == 10.0;
      float r = firefly ? length(p) : max(abs(p.x), abs(p.y)) * 1.5;
      if (r > 0.9) discard;
      opacity *= sprite.y * (r < 0.45 ? 1.0 : 0.5);
      shade = firefly ? (r < 0.45 ? 11 : 2) : (sprite.y > 0.5 ? 11 : 9);
    } else if (sprite.x == 11.0) {
      // A dragonfly: a red body with a dark head, and two pale wing pairs flickering between poses. Every part is at
      // least a texel thick at its size.
      vec2 w = vec2(abs(p.x) - 0.25, p.y - 0.25 - 0.3 * (sprite.y - 1.0));
      bool body = abs(p.y + 0.1) < 0.15 && abs(p.x) < 0.9;
      if (!body && length(w * vec2(1.4, 2.6)) > 0.5) discard;
      shade = !body ? 6 : p.x > 0.65 ? 18 : 3;
    } else if (sprite.x == 12.0) {
      // A leaf turning over as it falls: sprite.y narrows it edge-on and picks the face.
      if (abs(p.x) / max(abs(sprite.y), 0.2) + abs(p.y) * 1.3 > 0.85) discard;
      shade = sprite.y > 0.0 ? 2 : 7;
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
    // Flames, fireflies and sparks are light sources: alpha 1 marks them for the glow pass, facing the camera.
    if (flame || sprite.x == 10.0 || sprite.x == 13.0) worldNormalLight = vec4(normalize(vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2])) * 0.5 + 0.5, 1.0);
  }
`;
