import { parseArgs } from "node:util";
import { chromium, errors } from "playwright";

const origin = "http://localhost:3010";
const usage = "Usage: npm run shot -- <path> [out.png] [--size 1280x720]";

async function main(args: string[]) {
  const { positionals, values } = parseArgs({
    args,
    allowPositionals: true,
    options: { size: { type: "string", default: "1280x720" } },
  });
  const [path, output] = positionals;
  if (!path?.startsWith("/") || positionals.length > 2) throw new Error(usage);

  const url = new URL(path, origin);
  if (url.origin !== origin) throw new Error(usage);

  const dimensions = /^([1-9]\d*)x([1-9]\d*)$/.exec(values.size);
  const width = Number(dimensions?.[1]);
  const height = Number(dimensions?.[2]);
  if (!Number.isSafeInteger(width) || !Number.isSafeInteger(height)) {
    throw new Error(`Invalid viewport size "${values.size}". Use WIDTHxHEIGHT in pixels.`);
  }

  const filename = url.pathname.slice(1).replace(/\/$/, "").replace(/[^a-zA-Z0-9_-]+/g, "-");
  const screenshot = output ?? `art/build/shots/${filename || "index"}.png`;
  const browser = await chromium.launch({
    headless: true,
    args: ["--use-gl=angle", "--use-angle=swiftshader"],
  });

  try {
    const page = await browser.newPage({ viewport: { width, height } });
    const response = await page.goto(url.href);
    if (!response?.ok()) throw new Error(`Could not load ${url.href} (HTTP ${response?.status() ?? "unknown"}).`);

    try {
      await page.waitForFunction(
        () => (window as Window & { __mwReady?: boolean }).__mwReady === true,
        undefined,
        { timeout: 15_000 },
      );
    } catch (error) {
      if (!(error instanceof errors.TimeoutError)) throw error;
      console.warn("The page did not signal window.__mwReady within 15 seconds. Capturing the current view.");
    }

    await page.screenshot({ path: screenshot, type: "png" });
    console.log(`Saved ${screenshot} (${width}x${height})`);
  } finally {
    await browser.close();
  }
}

main(process.argv.slice(2)).catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
