import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it } from "vitest";
import { resolveExportPath } from "./preview";

it("maps routes to export files like a static host and stays inside the export", () => {
  const root = mkdtempSync(join(tmpdir(), "mw-preview-"));
  mkdirSync(join(root, "projects"));
  for (const file of ["index.html", "about.html", "projects.html", "projects/surfbit.html", "robots.txt"]) {
    writeFileSync(join(root, file), "");
  }

  expect(resolveExportPath(root, "/")).toBe(join(root, "index.html"));
  expect(resolveExportPath(root, "/?stats")).toBe(join(root, "index.html"));
  expect(resolveExportPath(root, "/about")).toBe(join(root, "about.html"));
  expect(resolveExportPath(root, "/projects")).toBe(join(root, "projects.html"));
  expect(resolveExportPath(root, "/projects/surfbit")).toBe(join(root, "projects/surfbit.html"));
  expect(resolveExportPath(root, "/robots.txt")).toBe(join(root, "robots.txt"));
  expect(resolveExportPath(root, "/missing")).toBeNull();
  expect(resolveExportPath(root, "/../../etc/passwd")).toBeNull();
  expect(resolveExportPath(root, "/%2e%2e/secret")).toBeNull();
  expect(resolveExportPath(root, "/%E0%A4%A")).toBeNull();
});
