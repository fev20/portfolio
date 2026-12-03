import assert from "node:assert/strict";
import fs from "node:fs";
import http from "node:http";
import { checkAiDemo } from "./check-ai-demo.mjs";
import path from "node:path";
import { createRequire } from "node:module";

const root = path.resolve(import.meta.dirname, "..");
const dist = path.join(root, "dist/public");
const { chromium } = createRequire(path.join(root, "tools/source-code-atlas/package.json"))("playwright-core");
const executablePath = process.env.ATLAS_CHROME || [
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome", "/usr/bin/chromium",
].find(fs.existsSync);
const types = { html:"text/html", js:"application/javascript", css:"text/css", json:"application/json", png:"image/png", jpg:"image/jpeg", svg:"image/svg+xml", webp:"image/webp", woff2:"font/woff2", pdf:"application/pdf", zip:"application/zip" };
const server = http.createServer((req, res) => {
  const pathname = new URL(req.url, "http://localhost").pathname;
  const file = path.resolve(dist, "." + pathname + (pathname.endsWith("/") ? "index.html" : ""));
  if (!file.startsWith(dist + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
    res.writeHead(404); res.end(); return;
  }
  res.setHeader("Content-Type", types[path.extname(file).slice(1)] || "application/octet-stream");
  fs.createReadStream(file).on("error", () => res.destroy()).pipe(res);
});
await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
const origin = "http://127.0.0.1:" + server.address().port;
let browser;
try {
  browser = await chromium.launch({ executablePath, headless: true });
  const page = await browser.newPage();
  const blocked = [], exceptions = [], apiRequests = [], fontRequests = new Map();
  await page.exposeFunction("recordPolicyViolation", directive => blocked.push(directive));
  await page.addInitScript(() => document.addEventListener("securitypolicyviolation",
    e => window.recordPolicyViolation(e.effectiveDirective)));
  page.on("pageerror", err => exceptions.push(err.name));
  page.on("request", req => { if (new URL(req.url()).pathname.startsWith("/api/")) apiRequests.push(req.method()); });
  page.on("response", res => { if (/fonts\.g(static|oogleapis)\.com|cdn\.jsdelivr\.net/.test(res.url())) fontRequests.set(new URL(res.url()).hostname, res.status()); });
  await page.goto(origin, {waitUntil:"domcontentloaded"});
  await page.locator("#root h1").first().waitFor({timeout:30000});
  assert.equal(await page.evaluate(async () => (await document.fonts.load('800 16px "Miel Jelly"')).length > 0), true);
  assert.equal(await page.locator('img[src*="miel-360"]').first().evaluate(async img => { await img.decode(); return img.naturalWidth > 0; }), true);
  const projects = JSON.parse(fs.readFileSync(path.join(root, "client/src/data/projects.json"), "utf8"));
  const sample = projects.find(project => project.files?.some(entry =>
    !entry.protection && typeof entry.url === "string" && /^\/files\/[^?#]+\.pdf$/i.test(entry.url)));
  assert(sample, "공개 PDF 미리보기를 검사할 프로젝트가 필요합니다.");
  await page.goto(origin + "/#/project/" + encodeURIComponent(sample.id), {waitUntil:"domcontentloaded"});
  const frame = page.locator('iframe[src*=".pdf"]');
  await frame.first().waitFor({timeout:30000});
  const pdf = await page.request.get(new URL(await frame.first().getAttribute("src"), origin).href);
  assert(pdf.ok() && (await pdf.body()).subarray(0,5).toString() === "%PDF-");
  await page.goto(origin + "/#/login", {waitUntil:"domcontentloaded"});
  await page.locator("#root").waitFor();
  assert.equal(await page.locator('input[type="password"]').count(), 0);
  for (const route of ["ai-demo", "source-code-atlas", "riscv-lab", "rrip-reproduction", "deadline-calendar", "moa-demo"]) {
    assert((await page.goto(origin + "/" + route + "/", {waitUntil:"load"})).ok());
    // Some standalone tools render the heading after their initial data request completes.
    await page.locator("h1").first().waitFor({ state: "visible", timeout: 30000 });
    if (route === "ai-demo") await checkAiDemo(page);
    if (route === "deadline-calendar") {
      await page.locator("#theme").click();
      assert.equal(await page.locator("#theme").getAttribute("aria-pressed"), "true");
    }
    if (route === "moa-demo") {
      await page.locator("#add-note").click();
      assert(await page.locator("#status").innerText());
      const field = page.locator('input[type="search"]');
      if (await field.count()) await field.fill("<sample> & text");
      assert.equal(await page.locator("sample").count(), 0);
    }
  }
  assert.deepEqual(apiRequests, []);
  assert.deepEqual(exceptions, []);
  assert.deepEqual(blocked, []);
  console.log("Pages UI, local font/image, PDF bytes, 6 tools, static login and browser CSP checks passed.");
  console.log("External font CDN response status:", Object.fromEntries(fontRequests));
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
