export const normalLightOutput = /* glsl */ `layout(location = 1) out vec4 worldNormalLight;`;
export const skipOutlineOutput = /* glsl */ `worldNormalLight = vec4(0.0);`;

const development = process.env.NODE_ENV === "development";

export const postFragmentShader = /* glsl */ `
  precision highp sampler3D;

  uniform sampler2D sceneColor;
  uniform sampler2D sceneDepth;
  uniform sampler2D sceneNormalLight;
  uniform sampler2D atlas;
  uniform bool overview;
  uniform vec2 deepWaterUv;
  uniform sampler3D colorLut;
  uniform vec2 outlineUv;
  uniform vec2 highlightUv;
  uniform mat4 projectionInverse;
  #ifdef PLAYER_SILHOUETTE
    uniform sampler2D playerDepth;
  #endif
  #ifdef BLOOM
    uniform sampler2D bloomTexture;
    uniform float bloomStrength;
  #endif
  #ifdef GRADE_ADJUST
    uniform float gradeSaturation;
    uniform float gradeTintAmount;
    uniform vec2 gradeTintUv;
  #endif
  #ifdef DARKEN
    uniform vec3 darken;
    uniform vec2 darkenUv;
  #endif
  ${development ? /* glsl */ `#ifdef LAB_SKY
    uniform bool skyEnabled;
    uniform vec3 skyUp;
    uniform vec2 skySwatches[4];
  #endif` : ""}
  out vec4 postColor;

  const ivec2 neighbors[4] = ivec2[4](ivec2(-1, 0), ivec2(1, 0), ivec2(0, -1), ivec2(0, 1));
  const vec3 luma = vec3(0.2126, 0.7152, 0.0722);

  vec4 readSceneColor(ivec2 pixel) {
    vec4 color = texelFetch(sceneColor, pixel, 0);
    return vec4(color.rgb / max(color.a, 1.0 / 255.0), color.a);
  }

  vec3 viewPosition(ivec2 pixel, float depth, ivec2 size) {
    vec2 uv = (vec2(pixel) + 0.5) / vec2(size);
    vec4 view = projectionInverse * vec4(uv * 2.0 - 1.0, depth * 2.0 - 1.0, 1.0);
    return view.xyz / view.w;
  }

  vec4 addOutlines(ivec2 pixel, vec4 color) {
    ivec2 size = textureSize(sceneColor, 0);
    float depth = texelFetch(sceneDepth, pixel, 0).r;
    // A tall overview sees beyond the ocean geometry. Keep its silhouette out of the map.
    if (overview && depth >= 1.0) return vec4(texture(atlas, deepWaterUv).rgb, 1.0);
    vec4 surface = texelFetch(sceneNormalLight, pixel, 0);
    bool background = depth >= 1.0 || (surface.a == 0.0 && surface.r == 1.0);
    if (!background && surface.a == 0.0) return color;

    vec3 position = viewPosition(pixel, depth, size);
    vec3 normal = normalize(surface.xyz * 2.0 - 1.0);
    vec3 darkest = color.a > 0.0 ? color.rgb : vec3(1.0);
    bool outerEdge = false;
    bool innerEdge = false;

    for (int i = 0; i < 4; i++) {
      ivec2 nearby = clamp(pixel + neighbors[i], ivec2(0), size - 1);
      float nearbyDepth = texelFetch(sceneDepth, nearby, 0).r;
      vec4 nearbySurface = texelFetch(sceneNormalLight, nearby, 0);
      if (nearbyDepth >= 1.0 || nearbySurface.a == 0.0) continue;

      vec3 nearbyNormal = normalize(nearbySurface.xyz * 2.0 - 1.0);
      vec3 delta = viewPosition(nearby, nearbyDepth, size) - position;
      float alignment = dot(normal, nearbyNormal);
      vec2 pixelStep = viewPosition(nearby, depth, size).xy - position.xy;
      float pixelWidth = length(pixelStep);
      float currentPlane = dot(delta, normal);
      float nearbyPlane = dot(delta, nearbyNormal);
      bool separated = background;
      if (!separated && abs(delta.z) > pixelWidth) {
        // A crease can cross between the two sample rays. An occlusion keeps
        // the nearer tangent plane in front on both rays.
        float towardCamera = sign(delta.z);
        // Leave shallow offsets between parallel faces, like foam, uninked.
        float tolerance = 0.25 * pixelWidth;
        if (alignment > 0.99) tolerance = max(tolerance, 0.02);
        separated = min(currentPlane * towardCamera, nearbyPlane * towardCamera) > tolerance;
      }

      if (separated && nearbyDepth < depth) {
        vec4 adjacent = readSceneColor(nearby);
        if (dot(adjacent.rgb, luma) < dot(darkest, luma)) darkest = adjacent.rgb;
        color.a = max(color.a, adjacent.a);
        outerEdge = true;
      } else if (!separated && alignment < 0.85 && currentPlane < 0.0 && nearbyPlane > 0.0) {
        // A tie goes to the face more directly visible to the camera.
        float lightDifference = surface.a - nearbySurface.a;
        innerEdge = innerEdge || lightDifference > 0.02 ||
          (abs(lightDifference) <= 0.02 && normal.z > nearbyNormal.z + 0.01);
      }
    }

    if (outerEdge) color.rgb = mix(darkest, texture(atlas, outlineUv).rgb, 0.85);
    else if (innerEdge) color.rgb = mix(color.rgb, texture(atlas, highlightUv).rgb, 0.14);
    return color;
  }

  void main() {
    ivec2 pixel = ivec2(gl_FragCoord.xy);
    vec4 color = addOutlines(pixel, readSceneColor(pixel));
    ${development ? /* glsl */ `#ifdef LAB_SKY
      if (skyEnabled && color.a == 0.0) {
        ivec2 size = textureSize(sceneColor, 0);
        vec3 ray = normalize(viewPosition(pixel, 1.0, size));
        float shade = clamp(dot(ray, skyUp) * 8.0, 0.0, 3.0);
        int band = min(2, int(shade));
        vec3 lower = texture(atlas, skySwatches[band]).rgb;
        vec3 upper = texture(atlas, skySwatches[band + 1]).rgb;
        color = vec4(mix(lower, upper, shade - float(band)), 1.0);
      }
    #endif` : ""}

    #ifdef DARKEN
      // Night: everything but light sources dims before their glow is added.
      if (texelFetch(sceneNormalLight, pixel, 0).a < 1.0) {
        vec3 hue = texture(atlas, darkenUv).rgb;
        hue /= max(hue.r, max(hue.g, hue.b));
        color.rgb = mix(vec3(dot(color.rgb, luma)), color.rgb, darken.z) * mix(vec3(1.0), hue, darken.x) * darken.y;
      }
    #endif

    #ifdef BLOOM
      vec3 glow = texture(bloomTexture, (vec2(pixel) + 0.5) / vec2(textureSize(sceneColor, 0))).rgb * bloomStrength;
      // Composite premultiplied, so glow also shows over transparent pixels.
      vec3 premultiplied = color.rgb * color.a + glow;
      color.a = max(color.a, clamp(max(glow.r, max(glow.g, glow.b)), 0.0, 1.0));
      color.rgb = premultiplied / max(color.a, 1.0 / 255.0);
    #endif

    #ifdef PLAYER_SILHOUETTE
      // Stagger the checker pattern so it spans both halves of a fading cutaway's Bayer pattern.
      if (((pixel.x ^ pixel.y ^ (pixel.y >> 1)) & 1) == 0) {
        float player = texelFetch(playerDepth, pixel, 0).r;
        float scene = texelFetch(sceneDepth, pixel, 0).r;
        // Allow for depth quantisation across the two raster passes.
        if (player < 1.0 && player > scene + 0.00000024) {
          color.rgb = mix(color.rgb, texture(atlas, highlightUv).rgb, 0.8);
        }
      }
    #endif

    float lutSize = float(textureSize(colorLut, 0).x);
    vec3 lutUv = (clamp(color.rgb, 0.0, 1.0) * (lutSize - 1.0) + 0.5) / lutSize;
    vec3 graded = texture(colorLut, lutUv).rgb;
    #ifdef GRADE_ADJUST
      graded = mix(vec3(dot(graded, luma)), graded, gradeSaturation);
      vec3 tint = texture(atlas, gradeTintUv).rgb;
      graded *= mix(vec3(1.0), tint / max(tint.r, max(tint.g, tint.b)), gradeTintAmount);
    #endif
    postColor = vec4(graded * color.a, color.a);
  }
`;
