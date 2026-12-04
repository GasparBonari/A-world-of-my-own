import { describe, expect, it } from "vitest";
import { pageMetadata, resolveSiteUrl } from "./site";

describe("resolveSiteUrl", () => {
  it("falls back to the dev server and keeps only the origin", () => {
    expect(resolveSiteUrl(undefined).href).toBe("http://localhost:3010/");
    expect(resolveSiteUrl("  ").href).toBe("http://localhost:3010/");
    expect(resolveSiteUrl("https://my-world.pages.dev/about?x=1").href).toBe("https://my-world.pages.dev/");
  });

  it("rejects non-http URLs", () => {
    expect(() => resolveSiteUrl("ftp://example.com")).toThrow(/http/);
    expect(() => resolveSiteUrl("not a url")).toThrow();
  });
});

describe("pageMetadata", () => {
  it("sets canonical, Open Graph and Twitter fields together", () => {
    const meta = pageMetadata({
      title: "SURFBIT",
      description: "A pixel-art store.",
      path: "/projects/surfbit",
      image: { src: "/content/projects/surfbit.png", alt: "Town square" },
    });
    expect(meta.alternates?.canonical).toBe("/projects/surfbit");
    expect(meta.openGraph).toMatchObject({ url: "/projects/surfbit", title: "SURFBIT" });
    expect(meta.twitter).toMatchObject({ card: "summary_large_image" });
    expect(pageMetadata({ title: "About", description: "d", path: "/about" }).twitter).toMatchObject({ card: "summary" });
  });
});
