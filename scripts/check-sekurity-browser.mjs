import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { preview } from "vite";
import { getCatalog } from "../client/src/data/catalog.mjs";
const wikiUrl = getCatalog("ko").projects.find(p => p.id === "sekurity-wiki").siteHref;
assert.ok(wikiUrl);
const root = path.resolve(import.meta.dirname, "..");
const { chromium } = createRequire(
  path.join(root, "tools/source-code-atlas/package.json")
)("playwright-core");
const server = await preview({
  configFile: false,
  root,
  appType: "mpa",
  build: { outDir: "dist/public" },
  preview: { host: "127.0.0.1", port: 0 },
});
const origin = "http://127.0.0.1:" + server.httpServer.address().port;
const browser = await chromium.launch({
  executablePath:
    process.env.ATLAS_CHROME ||
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  headless: true,
});
const errors = [];
await mkdir(path.join(root, "tmp/sekurity-qa"), { recursive: true });
try {
  for (const width of [390, 820, 1440]) {
    const page = await browser.newPage({
      viewport: { width, height: 950 },
      reducedMotion: "reduce",
    });
    page.on("pageerror", e => errors.push(e.message));
    await page.goto(origin);
    const cards = page.locator(".featured-works .featured-card");
    assert.equal(await cards.count(), 3);
    const boxes = await cards.evaluateAll(nodes =>
      nodes.map(node => {
        const r = node.getBoundingClientRect();
        return { y: r.y, width: r.width, height: r.height };
      })
    );
    if (width === 1440) {
      assert.equal(new Set(boxes.map(b => b.y)).size, 1);
      assert.ok(
        Math.max(...boxes.map(b => b.height)) -
          Math.min(...boxes.map(b => b.height)) <
          2
      );
    }
    await page
      .locator(".featured-works")
      .screenshot({
        path: path.join(root, `tmp/sekurity-qa/home-${width}.png`),
      });
    const wikiCard = cards.filter({ hasText: "seKUrity Wiki" });
    assert.equal(
      await wikiCard.getByRole("link", { name: "실제 서비스 방문하기" }).getAttribute("href"),
      wikiUrl
    );
    await wikiCard
      .getByRole("link", { name: "프로젝트 자세히 보기" })
      .click();
    await page.waitForURL(origin + "/projects/sekurity-wiki/");
    await page
      .getByRole("heading", { level: 1, name: "seKUrity Wiki" })
      .waitFor();
    assert.equal(await page.locator(".seku-timeline li").count(), 5);
    assert.equal(await page.locator(".seku-problems article").count(), 4);
    assert.equal(
      await page
        .getByRole("link", { name: "실제 서비스 방문하기" })
        .getAttribute("href"),
      wikiUrl
    );
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth
      )
    );
    await page.screenshot({
      path: path.join(root, `tmp/sekurity-qa/detail-${width}.png`),
      fullPage: true,
    });
    await page.goto(origin + "/en/projects/sekurity-wiki/");
    assert.equal(
      await page.getByRole("link", { name: "Visit live service" }).getAttribute("href"),
      wikiUrl
    );
    assert.ok((await page.locator(".seku-architecture").innerText()).includes(new URL(wikiUrl).host));
    await page
      .getByRole("heading", { name: "Architecture and technology choices" })
      .waitFor();
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth
      )
    );
    await page.close();
  }
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto(origin + "/projects/sekurity-wiki/");
  await page
    .getByRole("heading", { name: "기술적 문제 해결", exact: true })
    .waitFor();
  assert.equal(errors.length, 0, errors.join("\n"));
  console.log(
    "PASS — 3 viewport layouts, equal desktop cards, detail navigation, bilingual case studies, service URL, no overflow, static HTML and no page errors"
  );
} finally {
  await browser.close();
  await server.close();
}
