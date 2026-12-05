module.exports = function compactShader(source) {
  // Keep line breaks for GLSL directives and source diagnostics.
  return source.replace(/^[ \t]*(?:\/\/[^\r\n]*)?/gm, "");
};
