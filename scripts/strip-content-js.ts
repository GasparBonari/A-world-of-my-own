import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// Content pages are complete static HTML, so they ship no JavaScript (D45).
// Only the island home page keeps the Next.js runtime.
const KEEP_JS = new Set(["index.html"]);

const SCRIPT = /<script\b(?![^>]*\btype="application\/ld\+json")[^>]*>[\s\S]*?<\/script>/g;
const SCRIPT_LINK = /<link\b(?=[^>]*\b(?:as="script"|rel="modulepreload"))[^>]*\/?>/g;

/** Removes executable scripts and script preloads; keeps JSON-LD and everything else. */
export function stripScripts(html: string): string {
  return html.replace(SCRIPT, "").replace(SCRIPT_LINK, "");
}

function htmlFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return entry.name === "_next" ? [] : htmlFiles(path);
    return entry.name.endsWith(".html") ? [path] : [];
  });
}

function main() {
  const out = fileURLToPath(new URL("../out/", import.meta.url));
  let saved = 0;
  let pages = 0;
  for (const file of htmlFiles(out)) {
    if (KEEP_JS.has(relative(out, file))) continue;
    const html = readFileSync(file, "utf8");
    const stripped = stripScripts(html);
    if (/<script\b(?![^>]*application\/ld\+json)/.test(stripped)) {
      throw new Error(`${relative(out, file)} still contains a script after stripping`);
    }
    writeFileSync(file, stripped);
    saved += html.length - stripped.length;
    pages += 1;
  }
  console.log(`Stripped JavaScript from ${pages} content pages (${Math.round(saved / 1024)} KB of HTML removed).`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
