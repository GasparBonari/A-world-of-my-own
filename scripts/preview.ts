import { createReadStream, existsSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { networkInterfaces } from "node:os";
import { extname, join, resolve, sep } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

// Serves the static export like a static host, on the LAN, so phones can test
// the production build (`next start` doesn't serve `output: "export"`).
const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".json": "application/json",
  ".txt": "text/plain; charset=utf-8",
  ".xml": "application/xml",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".glb": "model/gltf-binary",
  ".pdf": "application/pdf",
};

/** The export file for a URL path: `/about` → `about.html`, `/` → `index.html`. */
export function resolveExportPath(root: string, urlPath: string): string | null {
  let decoded: string;
  try {
    decoded = decodeURIComponent(urlPath.split("?")[0]);
  } catch {
    return null;
  }
  const base = resolve(root);
  const path = resolve(base, `.${decoded}`);
  if (path !== base && !path.startsWith(base + sep)) return null;
  for (const candidate of [path, `${path}.html`, join(path, "index.html")]) {
    if (existsSync(candidate) && statSync(candidate).isFile()) return candidate;
  }
  return null;
}

function main() {
  const root = fileURLToPath(new URL("../out/", import.meta.url));
  if (!existsSync(join(root, "index.html"))) throw new Error("No export in out/. Run `npm run build` first.");
  const port = Number(process.env.PORT ?? 3011);

  createServer((request, response) => {
    const file = resolveExportPath(root, request.url ?? "/") ?? join(root, "404.html");
    response.writeHead(file.endsWith("404.html") && !request.url?.startsWith("/404") ? 404 : 200, {
      "Content-Type": TYPES[extname(file)] ?? "application/octet-stream",
      "Cache-Control": "no-store",
    });
    createReadStream(file).pipe(response);
  }).listen(port, "0.0.0.0", () => {
    const all = Object.entries(networkInterfaces()).flatMap(([name, list = []]) =>
      list.filter((address) => address.family === "IPv4" && !address.internal).map(({ address }) => ({ name, address })));
    // Wi-Fi and Ethernet first; container bridges and VPNs only when nothing else exists.
    const physical = all.filter(({ name }) => /^(wl|en|eth)/.test(name));
    const addresses = (physical.length ? physical : all).map(({ address }) => `http://${address}:${port}/?stats`);
    console.log(`Serving out/ on http://localhost:${port}/`);
    for (const address of addresses) console.log(`  On your phone (same Wi-Fi): ${address}`);
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
