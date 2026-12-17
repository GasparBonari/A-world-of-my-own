import { describe, expect, it } from "vitest";
import { dynamicImportLists, findDynamicImportScripts, formatResult, pageScriptUrls } from "./check-budgets";

describe("findDynamicImportScripts", () => {
  it("returns the JS of every dynamic import that contains the marker, once each", () => {
    const code: Record<string, string> = {
      "static/chunks/panel.js": "sections",
      "static/chunks/scheduler.js": "scheduler",
      "static/chunks/world.js": 'warn("THREE.WebGLRenderer: lost")',
    };
    const manifest = {
      1: { files: ["static/chunks/panel.css", "static/chunks/panel.js"] },
      2: { files: ["static/chunks/scheduler.js", "static/chunks/world.js"] },
    };
    expect(findDynamicImportScripts(manifest, (file) => code[file])).toEqual([
      "static/chunks/scheduler.js",
      "static/chunks/world.js",
    ]);
  });
});

describe("pageScriptUrls", () => {
  it("finds script sources and preloads but not JSON-LD or other preloads", () => {
    const html = [
      '<link rel="preload" as="script" href="/_next/a.js"/>',
      '<link rel="modulepreload" href="/_next/b.js">',
      '<link rel="preload" as="image" href="/content/x.png"/>',
      '<script src="/_next/c.js" async=""></script>',
      '<script src="/_next/a.js"></script>',
      '<script type="application/ld+json">{}</script>',
    ].join("");
    expect(pageScriptUrls(html)).toEqual(["/_next/a.js", "/_next/b.js", "/_next/c.js"]);
  });
});

it("formats headroom and overruns", () => {
  expect(formatResult({ name: "World", bytes: 900, limit: 1000, detail: "x" })).toMatch(/^ok {3}World .* 900 \/ 1,000 \(100 left\) {2}x$/);
  expect(formatResult({ name: "World", bytes: 1200, limit: 1000, detail: "x" })).toMatch(/^OVER World .*\(200 over\)/);
});

describe("dynamicImportLists", () => {
  it("returns the scripts of each dynamic import a chunk loads, without stylesheets", () => {
    const code = 'a.v(b=>Promise.all(["static/chunks/game.js","static/chunks/game.css"].map(b=>a.l(b))))' +
      ',x=["static/chunks/a.js","static/chunks/b.js"],y=["static/chunks/only.css"],z=["not a chunk"]';
    expect(dynamicImportLists(code)).toEqual([["static/chunks/game.js"], ["static/chunks/a.js", "static/chunks/b.js"]]);
  });
});
