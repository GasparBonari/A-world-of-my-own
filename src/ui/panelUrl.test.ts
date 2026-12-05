import { describe, expect, it } from "vitest";
import { panelHref, readPanelParam } from "./panelUrl";

describe("readPanelParam", () => {
  it("accepts known sections and projects only", () => {
    expect(readPanelParam("?s=about")).toBe("about");
    expect(readPanelParam("?s=life")).toBe("life");
    expect(readPanelParam("?s=travel")).toBe("travel");
    expect(readPanelParam("?s=projects/surfbit")).toBe("projects/surfbit");
    expect(readPanelParam("?s=projects%2Fsurfbit&x=1")).toBe("projects/surfbit");
    expect(readPanelParam("?s=projects/missing")).toBeNull();
    expect(readPanelParam("?s=")).toBeNull();
    expect(readPanelParam("")).toBeNull();
  });
});

describe("panelHref", () => {
  it("sets and clears ?s= while keeping other params and the hash", () => {
    expect(panelHref("http://x.test/", "projects/surfbit")).toBe("/?s=projects/surfbit");
    expect(panelHref("http://x.test/?q=1#top", "about")).toBe("/?q=1&s=about#top");
    expect(panelHref("http://x.test/?s=about&q=1", null)).toBe("/?q=1");
    expect(panelHref("http://x.test/?s=about", null)).toBe("/");
  });
});
