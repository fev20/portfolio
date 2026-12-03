import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { preview } from "vite";

const root = path.resolve(import.meta.dirname, "..");
const live = process.argv[2] === "--live";
const directory = path.resolve(root, live ? "dist/public" : (process.argv[2] || "dist/public"));
const { chromium } = createRequire(path.join(root, "tools/source-code-atlas/package.json"))("playwright-core");
const executablePath = process.env.ATLAS_CHROME || [
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/usr/bin/google-chrome", "/usr/bin/chromium",
].find(existsSync);
assert(executablePath, "Chrome or Edge is needed to verify video decoding.");
const server = live ? undefined : await preview({
  root, configFile: false, appType: "mpa", logLevel: "error",
  build: { outDir: directory }, preview: { host: "127.0.0.1", port: 0 },
});
const origin = live ? "https://miel02.site" : "http://127.0.0.1:" + server.httpServer.address().port;
let browser;

async function checkVideo(page, label) {
  await page.getByRole("button", { name: label + " 시연 영상보기", exact: true }).click();
  const video = page.locator("video");
  await video.waitFor();
  await page.waitForFunction(() => {
    const el = document.querySelector("video");
    return el && !el.paused && el.currentTime > 0.2 && el.videoWidth > 0;
  });
  const info = await video.evaluate(el => ({
    duration: el.duration, width: el.videoWidth, height: el.videoHeight,
    controls: el.controls, inline: el.playsInline, source: new URL(el.currentSrc).pathname,
    fit: getComputedStyle(el).objectFit, client: el.getBoundingClientRect().width,
  }));
  assert.equal(info.source, "/videos/embedded-doom-full.webm");
  assert.equal(info.width, 2560);
  assert.equal(info.height, 1440);
  assert(Math.abs(info.duration - 50.418) < 0.1);
  assert(info.controls && info.inline && info.fit === "contain" && info.client <= page.viewportSize().width);
  await video.evaluate(el => el.pause());
  assert(await video.evaluate(el => el.paused));
  await video.evaluate(el => { el.currentTime = el.duration * 0.6; });
  await page.waitForFunction(() => {
    const el = document.querySelector("video");
    return el && !el.seeking && Math.abs(el.currentTime - el.duration * 0.6) < 0.5;
  }, null, { timeout: 10000 });
  const landed = await video.evaluate(el => el.currentTime);
  assert(Math.abs(landed - info.duration * 0.6) < 0.5, "native seeking must move playback");
  await video.evaluate(el => { el.volume = 0.3; });
  assert.equal(await video.evaluate(el => el.volume), 0.3);
  await video.evaluate(el => { void el.play().catch(() => {}); });
  await page.waitForFunction(() => !document.querySelector("video").paused, null, { timeout: 10000 });
  assert.equal(await video.evaluate(el => el.paused), false);
  return video.elementHandle();
}

try {
  browser = await chromium.launch({ executablePath, headless: true });
  for (const [name, width, height] of [["desktop", 1440, 900], ["phone", 390, 844]]) {
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: "reduce" });
    const page = await context.newPage();
    const errors = [], mediaRequests = [];
    page.on("pageerror", err => errors.push(err.name));
    page.on("console", msg => { if (msg.type() === "error") errors.push(msg.type()); });
    page.on("request", req => { if (new URL(req.url()).pathname.endsWith(".webm")) mediaRequests.push(req); });
    await page.exposeFunction("recordMediaIssue", issue => errors.push(issue));
    await page.addInitScript(() => {
      document.addEventListener("error", event => {
        if (event.target instanceof HTMLMediaElement) window.recordMediaIssue("media error");
      }, true);
      document.addEventListener("securitypolicyviolation", event => window.recordMediaIssue(event.effectiveDirective));
    });
    const response = await page.goto(origin + "/demos/embedded-doom-port/", { waitUntil: "networkidle" });
    assert.equal(response.status(), 200);
    assert.equal(await page.getByText("시연 영상보기", { exact: true }).count(), 2);
    assert.equal(await page.getByText("영상 준비 중", { exact: true }).count(), 2);
    assert.equal(await page.locator("video").count(), 0);
    assert.equal(mediaRequests.length, 0, "video must not load before the visitor clicks");
    const gameplayPoster = page.locator("img[src*='embedded-doom-poster.jpg']").last();
    await gameplayPoster.scrollIntoViewIfNeeded();
    await gameplayPoster.evaluate(img => img.decode());
    const main = await checkVideo(page, "전체 영상");
    const gameplay = await checkVideo(page, "실행 화면");
    assert.equal(await page.locator("video").count(), 1);
    if (name === "desktop") {
      await gameplay.evaluate(el => el.requestFullscreen());
      assert(await gameplay.evaluate(el => document.fullscreenElement === el));
      await page.evaluate(() => document.exitFullscreen());
    }
    assert(await main.evaluate(el => !el.isConnected && el.paused && !el.hasAttribute("src")));
    await page.getByRole("button", { name: "실행 화면 재생 종료", exact: true }).click();
    assert.equal(await page.locator("video").count(), 0);
    assert(await gameplay.evaluate(el => !el.isConnected && el.paused && !el.hasAttribute("src")));
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    assert.deepEqual(errors, []);
    console.log(name + ": both players decoded the 2560×1440, 50.418s original; pause, seek, volume, switch and stop passed.");
    await context.close();
  }
} finally {
  await browser?.close();
  await server?.close();
}
