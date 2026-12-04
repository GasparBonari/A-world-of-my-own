import { describe, expect, it } from "vitest";
import { stripScripts } from "./strip-content-js";

describe("stripScripts", () => {
  it("removes external, inline and preloaded scripts but keeps styles, images and JSON-LD", () => {
    const html = [
      '<head><link rel="stylesheet" href="/a.css"/>',
      '<link rel="preload" as="script" fetchPriority="low" href="/_next/b.js"/>',
      '<link rel="modulepreload" href="/_next/c.js">',
      '<link rel="preload" as="image" href="/content/x.png"/>',
      '<script src="/_next/d.js" async=""></script>',
      '<script noModule="" src="/_next/polyfill.js"></script>',
      '<script type="application/ld+json">{"@type":"Person"}</script></head>',
      '<body><h1>Hi</h1><script>self.__next_f.push([1,"<p>x</p>"])</script></body>',
    ].join("");

    expect(stripScripts(html)).toBe(
      [
        '<head><link rel="stylesheet" href="/a.css"/>',
        '<link rel="preload" as="image" href="/content/x.png"/>',
        '<script type="application/ld+json">{"@type":"Person"}</script></head>',
        "<body><h1>Hi</h1></body>",
      ].join(""),
    );
  });
});
