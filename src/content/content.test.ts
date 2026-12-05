import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { contact } from "./contact";
import { education } from "./education";
import { experience } from "./experience";
import { life } from "./life";
import { profile } from "./profile";
import { getProject, projects } from "./projects";
import { getSection, isSectionId, projectSectionId, sectionForPath, sectionIdForPath, sections } from "./sections";
import { skillGroups } from "./skills";
import { trips } from "./travel";
import { filled, isTodo, shown, todo, type Image, type Link } from "./types";

const content = { profile, projects, experience, skillGroups, education, contact, life };
const publicDir = join(process.cwd(), "public");

function strings(value: unknown, path: string): [string, string][] {
  if (typeof value === "string") return [[path, value]];
  if (Array.isArray(value)) return value.flatMap((item, i) => strings(item, `${path}[${i}]`));
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([key, item]) => strings(item, `${path}.${key}`));
  }
  return [];
}

function arrays(value: unknown, path: string): [string, unknown[]][] {
  if (Array.isArray(value)) {
    return [[path, value], ...value.flatMap((item, i) => arrays(item, `${path}[${i}]`))];
  }
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([key, item]) => arrays(item, `${path}.${key}`));
  }
  return [];
}

function imageSize(bytes: Buffer): { width: number; height: number } {
  if (bytes.toString("latin1", 1, 4) === "PNG") {
    return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
  }
  // JPEG: walk segments to the first start-of-frame marker.
  for (let i = 2; i < bytes.length; ) {
    const marker = bytes[i + 1];
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { width: bytes.readUInt16BE(i + 7), height: bytes.readUInt16BE(i + 5) };
    }
    i += 2 + bytes.readUInt16BE(i + 2);
  }
  throw new Error("unsupported image format");
}

const images: Image[] = [
  ...projects.flatMap((p) => p.images),
  ...(profile.photo ? [profile.photo] : []),
  ...(life.photos ?? []),
  ...trips.flatMap(({ photo }) => photo ? [photo] : []),
];
const links: Link[] = [...profile.links, ...contact.links];
const urls = [...links.map((link) => link.href), ...projects.flatMap((p) => [p.repo, p.live])].filter(
  (url): url is string => url !== undefined,
);

describe("content", () => {
  it("has no empty required text or lists", () => {
    for (const [path, text] of strings({ ...content, trips }, "content")) {
      expect(text.trim(), path).not.toBe("");
    }
    for (const [path, list] of arrays(content, "content")) {
      expect(list.length, path).toBeGreaterThan(0);
    }
  });

  it("marks every placeholder as TODO(owner) with a description", () => {
    expect(isTodo(todo("pitch"))).toBe(true);
    for (const [path, text] of strings({ ...content, trips }, "content")) {
      if (/TODO/i.test(text)) expect(text, path).toMatch(/^TODO\(owner\): \S/);
    }
  });

  it("hides placeholders from visitors", () => {
    expect(shown(todo("pitch"))).toBeUndefined();
    expect(shown(undefined)).toBeUndefined();
    expect(shown("Remote")).toBe("Remote");
    expect(filled(["React", todo("tech"), "Vite"])).toEqual(["React", "Vite"]);
  });

  it("links the CV only once public/cv.pdf exists", () => {
    const pdf = existsSync(join(publicDir, "cv.pdf"));
    expect(profile.cv === "/cv.pdf", "set profile.cv to /cv.pdf when the file exists").toBe(pdf);
  });

  it("uses unique, URL-safe project slugs", () => {
    const slugs = projects.map((p) => p.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
    expect(getProject("surfbit")?.title).toBe("SURFBIT");
    expect(getProject("missing")).toBeUndefined();
  });

  it("links only to absolute https URLs", () => {
    for (const url of urls) expect(new URL(url).protocol, url).toBe("https:");
    expect(contact.email).toMatch(/^[^\s@]+@[^\s@]+\.[^\s@]+$/);
  });

  it("points every image at a file in public/content with its real size and alt text", () => {
    for (const image of images) {
      expect(image.src, image.src).toMatch(/^\/content\//);
      const file = join(publicDir, image.src);
      expect(existsSync(file), image.src).toBe(true);
      expect(imageSize(readFileSync(file)), image.src).toEqual({ width: image.width, height: image.height });
      expect(image.alt.length, image.src).toBeGreaterThan(10);
    }
  });

  it("writes dates as YYYY or YYYY-MM, with end after start", () => {
    for (const entry of [...experience, ...education]) {
      for (const date of [entry.start, entry.end]) {
        if (date !== undefined && !isTodo(date)) expect(date).toMatch(/^\d{4}(-(0[1-9]|1[0-2]))?$/);
      }
      if (entry.end && !isTodo(entry.start) && !isTodo(entry.end)) {
        expect(entry.end >= entry.start, `${entry.start} → ${entry.end}`).toBe(true);
      }
    }
  });

  it("uses complete, uniquely identified trips with a year and valid map coordinates", () => {
    expect(new Set(trips.map(({ id }) => id)).size).toBe(trips.length);
    for (const { id, place, country, year, coordinates } of trips) {
      expect(id).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
      expect(shown(place), id).toBeDefined();
      expect(shown(country), id).toBeDefined();
      expect(year, id).toMatch(/^\d{4}$/);
      expect(Math.abs(coordinates.latitude), id).toBeLessThanOrEqual(90);
      expect(Math.abs(coordinates.longitude), id).toBeLessThanOrEqual(180);
    }
  });
});

describe("sections", () => {
  it("lists each top-level section once with its own route", () => {
    expect(sections.map((s) => s.id)).toEqual(["about", "experience", "skills", "projects", "contact", "cv", "life", "travel"]);
    expect(new Set(sections.map((s) => s.route)).size).toBe(sections.length);
    for (const section of sections) expect(section.route).toBe(`/${section.id}`);
  });

  it("finds the section a page path belongs to", () => {
    expect(sectionForPath("/about")?.id).toBe("about");
    expect(sectionForPath("/projects/surfbit")?.id).toBe("projects");
    expect(sectionForPath("/cv/")?.id).toBe("cv");
    expect(sectionForPath("/")).toBeUndefined();
    expect(sectionForPath("/lab")).toBeUndefined();
    expect(sectionIdForPath("/projects/surfbit/")).toBe("projects/surfbit");
    expect(sectionIdForPath("/cv")).toBe("cv");
    expect(sectionIdForPath("/")).toBeUndefined();
    expect(sectionIdForPath("/projects/missing")).toBeUndefined();
  });

  it("resolves every project and rejects unknown ids", () => {
    for (const project of projects) {
      const id = projectSectionId(project.slug);
      expect(getSection(id)).toEqual({ id, title: project.title, route: `/projects/${project.slug}` });
    }
    for (const bad of ["", "home", "projects", "projects/", "projects/missing", "about/extra", "constructor"]) {
      expect(isSectionId(bad), bad).toBe(bad === "projects");
    }
  });
});
