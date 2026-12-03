import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { preview } from "vite";

const root = path.resolve(import.meta.dirname, "..");
const dirs = process.argv.slice(2);
if (!dirs.length)
  throw Error(
    "Provide a built site directory (optionally a previous build first)."
  );
const { chromium } = createRequire(
  path.join(root, "tools/source-code-atlas/package.json")
)("playwright-core");
const executablePath =
  process.env.ATLAS_CHROME ||
  [
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].find(fs.existsSync);
const browser = await chromium.launch({ executablePath, headless: true });
try {
  for (const dir of dirs) {
    const server = await preview({
      root,
      configFile: false,
      appType: "mpa",
      logLevel: "error",
      build: { outDir: path.resolve(dir) },
      preview: { host: "127.0.0.1", port: 0 },
    });
    try {
      const origin = "http://127.0.0.1:" + server.httpServer.address().port;
      const samples = [];
      for (let i = 0; i < 3; i++) {
        const context = await browser.newContext({
          viewport: { width: 1440, height: 900 },
          reducedMotion: "reduce",
        });
        await context.route("**/*", route =>
          new URL(route.request().url()).origin === origin
            ? route.continue()
            : route.abort()
        );
        const page = await context.newPage();
        await page.goto(origin, { waitUntil: "networkidle" });
        await page.locator("h1").first().waitFor();
        // Give both builds the same observation window, including deferred decorative paint.
        await page.waitForTimeout(3000);
        await page.waitForLoadState("networkidle");
        const totals = await page.evaluate(async () => {
          await document.fonts.ready;
          const totals = {
            js: 0,
            css: 0,
            image: 0,
            font: 0,
            html: performance.getEntriesByType("navigation")[0].encodedBodySize,
            toolJs: 0,
          };
          for (const r of performance.getEntriesByType("resource")) {
            const u = new URL(r.name);
            if (u.origin !== location.origin) continue;
            const key = /\.js$/.test(u.pathname)
              ? "js"
              : /\.css$/.test(u.pathname)
                ? "css"
                : /\.(?:jpe?g|png|webp|svg)$/.test(u.pathname)
                  ? "image"
                  : /\.woff2?$/.test(u.pathname)
                    ? "font"
                    : null;
            if (key) totals[key] += r.encodedBodySize;
            if (
              key === "js" &&
              /^\/(?:ai-demo|riscv-lab|source-code-atlas|deadline-calendar|moa-demo|rrip-reproduction)\//.test(
                u.pathname
              )
            )
              totals.toolJs++;
          }
          return totals;
        });
        samples.push(totals);
        await context.close();
      }
      const median = Object.fromEntries(
        Object.keys(samples[0]).map(k => [
          k,
          samples.map(v => v[k]).sort((a, b) => a - b)[1],
        ])
      );
      const imageBytes = samples.map(v => v.image);
      console.log(dir, JSON.stringify({ median, imageRange: [Math.min(...imageBytes), Math.max(...imageBytes)] }));
    } finally {
      await server.close();
    }
  }
} finally {
  await browser.close();
}
