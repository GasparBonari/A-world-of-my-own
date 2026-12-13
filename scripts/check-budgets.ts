import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { gzipSync } from "node:zlib";

/**
 * Byte budgets from ARCHITECTURE.md → Performance budgets, checked after every
 * export so a step can't drift past one unnoticed. Draw calls, triangles and
 * frame rate need a browser and stay manual.
 */
export const BUDGETS = {
  /** Deferred world scripts (three + R3F + world code), gzip level 9. A tripwire, raised as steps need it (D111). */
  worldScripts: 300_000,
  /** JavaScript on any exported content page, gzip level 9. */
  contentPageScripts: 100_000,
  /** Generated GLBs, atlas and sprites plus exported fonts. */
  assets: 3_000_000,
  /** The sound engine, loaded only once the visitor turns Sound on (7d.10, D105), gzip level 9. */
  soundScripts: 6_000,
  /** One game's download when it starts: the shared game core, overlay and host plus its own chunks (8.3), gzip level 9. */
  gameScripts: 40_000,
} as const;

/** A string three.js's renderer keeps after minification; marks the world's import. */
const WORLD_MARKER = "THREE.WebGLRenderer";
/** A Web Audio call only the sound engine makes. */
const SOUND_MARKER = "createBiquadFilter";
/** The game records' storage key and the overlay's exit button: only game code has them. */
export const GAME_MARKERS = ["my-world-game-record:", "Back to the island"];

export type LoadableManifest = Record<string, { files: string[] }>;

/** The JS files of every dynamic import whose code contains `marker`. */
export function findDynamicImportScripts(
  manifest: LoadableManifest,
  read: (file: string) => string,
  marker: string = WORLD_MARKER,
): string[] {
  const groups = Object.values(manifest).map((entry) => entry.files.filter((file) => file.endsWith(".js")));
  const matching = groups.filter((files) => files.some((file) => read(file).includes(marker)));
  return [...new Set(matching.flat())].sort();
}

/** The JS files each dynamic import in `code` loads, one list per import, as Turbopack writes them. */
export function dynamicImportLists(code: string): string[][] {
  return [...code.matchAll(/\[((?:"static\/chunks\/[^"]+",?)+)\]/g)]
    .map(([, list]) => [...list.matchAll(/"(static\/chunks\/[^"]+\.js)"/g)].map(([, file]) => file))
    .filter((files) => files.length > 0);
}

export const gzipSize = (data: string | Buffer) => gzipSync(data, { level: 9 }).length;

/** Script URLs a page loads: `<script src>` and script preloads. JSON-LD has no src. */
export function pageScriptUrls(html: string): string[] {
  const urls = new Set<string>();
  for (const match of html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)) urls.add(match[1]);
  for (const match of html.matchAll(/<link\b(?=[^>]*\b(?:as="script"|rel="modulepreload"))[^>]*\bhref="([^"]+)"/g)) {
    urls.add(match[1]);
  }
  return [...urls].sort();
}

export interface BudgetResult {
  name: string;
  bytes: number;
  limit: number;
  detail: string;
}

export function formatResult({ name, bytes, limit, detail }: BudgetResult): string {
  const status = bytes <= limit ? "ok  " : "OVER";
  const headroom = limit - bytes;
  return `${status} ${name.padEnd(22)} ${bytes.toLocaleString("en").padStart(10)} / ${limit.toLocaleString("en")} (${headroom >= 0 ? `${headroom.toLocaleString("en")} left` : `${(-headroom).toLocaleString("en")} over`})  ${detail}`;
}

function files(directory: string, keep: (path: string) => boolean): string[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return files(path, keep);
    return keep(path) ? [path] : [];
  });
}

function main() {
  const root = fileURLToPath(new URL("../", import.meta.url));
  const out = join(root, "out");
  const nextDir = join(root, ".next");
  const results: BudgetResult[] = [];

  const manifestPath = join(nextDir, "server/app/page/react-loadable-manifest.json");
  const manifest = JSON.parse(readFileSync(manifestPath, "utf8")) as LoadableManifest;
  const readStatic = (file: string) => readFileSync(join(out, "_next", file), "utf8");
  const world = findDynamicImportScripts(manifest, readStatic);
  if (world.length === 0) throw new Error(`No dynamic import in ${relative(root, manifestPath)} contains ${WORLD_MARKER}`);
  const worldSizes = world.map((file) => gzipSize(readStatic(file)));
  results.push({
    name: "World scripts (gz)",
    bytes: worldSizes.reduce((sum, size) => sum + size, 0),
    limit: BUDGETS.worldScripts,
    detail: `${world.length} chunks: ${worldSizes.map((size) => size.toLocaleString("en")).join(" + ")}`,
  });

  const sound = files(join(out, "_next/static/chunks"), (path) => path.endsWith(".js"))
    .map((path) => relative(join(out, "_next"), path))
    .filter((file) => !world.includes(file) && readStatic(file).includes(SOUND_MARKER));
  if (sound.length === 0) throw new Error(`No chunk outside the world scripts contains ${SOUND_MARKER}`);
  results.push({
    name: "Sound scripts (gz)",
    bytes: sound.reduce((sum, file) => sum + gzipSize(readStatic(file)), 0),
    limit: BUDGETS.soundScripts,
    detail: `${sound.length} chunk${sound.length === 1 ? "" : "s"}, loaded only with Sound on`,
  });

  // Nothing from `src/games` may download before a game starts (8.3).
  const home = pageScriptUrls(readFileSync(join(out, "index.html"), "utf8"))
    .filter((url) => url.startsWith("/_next/"))
    .map((url) => url.slice("/_next/".length));
  const earlyMarkers = [...GAME_MARKERS, '"character_surf"', '"character_snow"'];
  const early = [...new Set([...world, ...home])].filter((file) => {
    const code = readStatic(file);
    return earlyMarkers.some((marker) => code.includes(marker));
  });
  if (early.length > 0) throw new Error(`Game code loads with the page or the world: ${early.join(", ")}`);
  const lazy = files(join(out, "_next/static/chunks"), (path) => path.endsWith(".js"))
    .map((path) => relative(join(out, "_next"), path))
    .filter((file) => !world.includes(file) && !sound.includes(file));
  const core = lazy.filter((file) => GAME_MARKERS.some((marker) => readStatic(file).includes(marker)));
  const games = core.flatMap((file) => dynamicImportLists(readStatic(file)))
    .map((list) => list.filter((file) => !core.includes(file) && !world.includes(file)));
  if (core.length === 0 || games.length === 0) throw new Error(`No game core or game chunks contain ${GAME_MARKERS.join(" or ")}`);
  const coreBytes = core.reduce((sum, file) => sum + gzipSize(readStatic(file)), 0);
  const gameBytes = games.map((list) => list.reduce((sum, file) => sum + gzipSize(readStatic(file)), 0));
  const largest = Math.max(...gameBytes);
  results.push({
    name: "Game scripts (gz)",
    bytes: coreBytes + largest,
    limit: BUDGETS.gameScripts,
    detail: `per game: core ${coreBytes.toLocaleString("en")} (${core.length} chunks) + largest game ${largest.toLocaleString("en")} of ${games.length}`,
  });

  let worstPage = { page: "", bytes: 0 };
  for (const page of files(out, (path) => path.endsWith(".html") && !path.includes("/_next/"))) {
    const name = relative(out, page);
    if (name === "index.html") continue;
    const bytes = pageScriptUrls(readFileSync(page, "utf8"))
      .filter((url) => url.startsWith("/_next/"))
      .reduce((sum, url) => sum + gzipSize(readFileSync(join(out, url))), 0);
    if (bytes >= worstPage.bytes) worstPage = { page: name, bytes };
  }
  results.push({
    name: "Content page JS (gz)",
    bytes: worstPage.bytes,
    limit: BUDGETS.contentPageScripts,
    detail: worstPage.bytes > 0 ? `largest: ${worstPage.page}` : "every content page ships none (D45)",
  });

  const assets = [
    ...files(join(out, "assets/gen"), () => true),
    ...files(join(out, "assets/sprites"), () => true),
    ...files(join(out, "_next/static/media"), (path) => /\.(woff2?|ttf|otf)$/.test(path)),
  ];
  results.push({
    name: "Assets + fonts",
    bytes: assets.reduce((sum, path) => sum + statSync(path).size, 0),
    limit: BUDGETS.assets,
    detail: `${assets.length} files in generated assets, sprites and fonts`,
  });

  console.log("Budgets (ARCHITECTURE.md → Performance budgets):");
  for (const result of results) console.log(`  ${formatResult(result)}`);
  const over = results.filter((result) => result.bytes > result.limit);
  if (over.length > 0) {
    console.error(`Over budget: ${over.map((result) => result.name).join(", ")}.`);
    process.exit(1);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
