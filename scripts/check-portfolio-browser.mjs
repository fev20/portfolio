import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { createRequire } from "node:module";
import { preview } from "vite";
import { getCatalog } from "../client/src/data/catalog.mjs";

const root = path.resolve(import.meta.dirname, "..");
const { chromium } = createRequire(
  path.join(root, "tools/source-code-atlas/package.json")
)("playwright-core");
const executablePath =
  process.env.ATLAS_CHROME ||
  [
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ].find(existsSync);
const server = await preview({
  configFile: false,
  root,
  appType: "mpa",
  logLevel: "error",
  build: { outDir: path.join(root, "dist/public") },
  preview: { host: "127.0.0.1", port: 0 },
});
const origin = "http://127.0.0.1:" + server.httpServer.address().port;
const dir = path.join(root, "tmp/portfolio-qa");
const errors = new Set(),
  violations = new Set();
let browser;
try {
  browser = await chromium.launch({ executablePath, headless: true });
  await mkdir(dir, { recursive: true });
  const featured = getCatalog("en").featured[0];
  const publicProject = getCatalog("ko").projects.find(p => p.downloads.length);
  for (const [key, width, height] of [
    ["phone", 390, 844],
    ["tablet", 820, 1180],
    ["desktop", 1440, 900],
  ]) {
    const ctx = await browser.newContext({
      viewport: { width, height },
      reducedMotion: "reduce",
      deviceScaleFactor: 1,
    });
    const page = await ctx.newPage();
    page.on("response", r => {
      if (r.status() >= 400 && r.url().startsWith(origin))
        errors.add("HTTP " + r.status() + " " + new URL(r.url()).pathname);
    });
    page.on("pageerror", e => errors.add(e.name));
    page.on("console", msg => {
      if (msg.type() === "error")
        errors.add(
          (msg.location().url
            ? new URL(msg.location().url).pathname + " "
            : "") +
            msg
              .text()
              .replace(/https?:\/\/\S+/g, "[resource]")
              .slice(0, 170)
        );
    });
    await page.exposeFunction("cspIssue", d => violations.add(d));
    await page.addInitScript(() =>
      document.addEventListener("securitypolicyviolation", e =>
        window.cspIssue(e.effectiveDirective)
      )
    );
    const checkWidth = async () =>
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1
        ),
        "horizontal overflow: " + key + " " + new URL(page.url()).pathname
      );
    async function go(url) {
      assert.equal(
        (
          await page.goto(origin + url, { waitUntil: "domcontentloaded" })
        ).status(),
        200
      );
      await page.locator("#root h1").first().waitFor();
      await page.evaluate(() => document.fonts.ready);
      await checkWidth();
    }
    await go("/");
    await page.locator(".hero-portrait img").evaluate(img => img.decode());
    await page.keyboard.press("Tab");
    assert(
      await page.evaluate(() =>
        document.activeElement?.matches('a[href="#portfolio-content"]')
      )
    );
    await page.keyboard.press("Enter");
    assert(
      await page.evaluate(
        () => document.activeElement?.id === "portfolio-content"
      )
    );
    await page.screenshot({ path: path.join(dir, key + "-home.png") });
    await page.locator('.site-bar a[hreflang="en"]').click();
    await page.waitForURL(origin + "/en/**");
    assert.equal(await page.locator("html").getAttribute("lang"), "en");
    await checkWidth();
    const backdrop = () =>
      page.locator("body").evaluate(el => getComputedStyle(el).backgroundColor);
    const lightColor = await backdrop();
    await page.getByRole("button", { name: "Dark theme", exact: true }).click();
    await page.waitForFunction(() =>
      document.documentElement.classList.contains("dark")
    );
    await page.waitForFunction(() => {
      const el = document.body;
      const rgb = el && getComputedStyle(el).backgroundColor.match(/\d+/g);
      return rgb && rgb.slice(0, 3).every(v => Number(v) < 100);
    });
    assert.notEqual(await backdrop(), lightColor);
    await page.screenshot({ path: path.join(dir, key + "-en-dark.png") });
    await go("/");
    const selected = page.locator(".featured-works .featured-card");
    assert.equal(await selected.count(), 3);
    assert.match(await selected.nth(0).locator("h3 a").getAttribute("href"), /\/projects\/homecam-doom\/$/);
    assert.match(await selected.nth(1).locator("h3 a").getAttribute("href"), /\/projects\/embediz-research-website\/$/);
    await page.getByRole("link", { name: "대표작업 전체 보기", exact: true }).focus();
    await page.keyboard.press("Enter");
    await page.waitForURL(origin + "/featured/");
    await page.getByRole("heading", { level: 1, name: "대표 작업" }).waitFor();
    const collection = page.locator("main .featured-card");
    assert.equal(await collection.count(), getCatalog("ko").featured.length);
    if (key === "desktop") {
      for (const card of await collection.all()) {
        await card.locator("img").evaluate(img => img.decode());
        const href = await card.locator("h2 a").getAttribute("href");
        assert.equal((await page.request.get(origin + href)).status(), 200);
      }
    }
    await checkWidth();
    await page.locator('.site-bar a[hreflang="en"]').click();
    await page.waitForURL(origin + "/en/featured/");
    await page.getByRole("link", { name: featured.title, exact: true }).click();
    await page.waitForURL(origin + featured.href);
    await page.getByRole("link", { name: "Watch the device demonstration" }).waitFor();
    assert.equal(await page.getByRole("link", { name: "Watch the device demo (Korean)", exact: true }).getAttribute("href"), "/demos/embedded-doom-port/");
    assert.equal(
      await page.locator("link[rel=canonical]").getAttribute("href"),
      "https://miel02.site" + featured.href
    );
    assert(
      await page
        .getByRole("heading", { name: featured.title, exact: true })
        .count()
    );
    await page.reload();
    await page
      .getByRole("heading", { name: featured.title, exact: true })
      .waitFor();
    await page.locator('.site-bar a[hreflang="ko"]').click();
    await page.waitForURL(origin + featured.href.slice(3));
    await page.goBack();
    await page.waitForURL(origin + featured.href);
    for (const locale of ["ko", "en"]) {
      const catalog = getCatalog(locale);
      const website = catalog.featured.find(item => item.id === "embediz-research-website");
      const study = catalog.projects.find(item => item.id === "embediz2");
      const prefix = locale === "en" ? "/en" : "";
      for (const path of ["/", "/featured/"]) {
        await go(prefix + path);
        const actions = page.locator('[aria-labelledby="featured-title-embediz-research-website"] .featured-actions a');
        assert.deepEqual(await actions.evaluateAll(links => links.map(a => a.getAttribute("href"))), [website.href, website.siteHref]);
        await actions.first().click();
        await page.waitForURL(origin + website.href);
        const detail = page.locator("main");
        await detail.getByRole("heading", { level: 1, name: website.title, exact: true }).waitFor();
        assert.equal(await detail.locator(".research-topics, #embediz2").count(), 0);
        assert.equal(await detail.locator('a[href*="/projects/secure-boot/"]').count(), 0);
        assert.equal(await detail.locator("a[href='" + website.siteHref + "']").count(), 1);
        const copy = await detail.innerText();
        for (const topic of study.topics) assert(!copy.includes(topic.period));
        await checkWidth();
      }
      await go(study.href);
      const topics = page.locator("main .research-topics section");
      assert.equal(await topics.count(), study.topics.length);
      for (const topic of study.topics) {
        const row = topics.filter({ hasText: topic.title });
        assert.equal(await row.locator("h2 span").innerText(), topic.period);
        assert.equal(await row.locator("p").textContent(), topic.summary);
      }
    }
    await go("/en/search/?q=RISC");
    const input = page.locator("main input").first();
    await input.fill("  RiSc   ");
    const list = page.locator(".visitor-results");
    await list.getByRole("link").first().waitFor();
    await input.fill("소스 코드 지도");
    await list.getByRole("link").first().waitFor();
    await input.fill("<unmatched-fixture>");
    await page.waitForFunction(
      () => !document.querySelector(".visitor-results li")
    );
    assert.equal(await page.locator("unmatched-fixture").count(), 0);
    await input.fill("cache");
    await list.getByRole("link").first().waitFor();
    await checkWidth();
    await page.screenshot({ path: path.join(dir, key + "-search.png") });
    await go("/#/project/" + publicProject.id);
    await page.waitForURL(origin + publicProject.href);
    assert((await page.locator("iframe[src*='.pdf']").count()) > 0);
    await ctx.close();
  }
  const noJs = await browser.newContext({ javaScriptEnabled: false });
  const staticPage = await noJs.newPage();
  assert.equal((await staticPage.goto(origin + featured.href)).status(), 200);
  assert(
    await staticPage
      .getByRole("heading", { name: featured.title, exact: true })
      .isVisible()
  );
  assert(
    await staticPage.getByText(featured.problem, { exact: true }).isVisible()
  );
  await staticPage.goto(origin);
  const aboutText = staticPage.locator("#about blockquote");
  assert.equal(
    await aboutText.evaluate(el => getComputedStyle(el).opacity),
    "1"
  );
  await noJs.close();
  assert.deepEqual([...violations], []);
  assert.deepEqual([...errors], []);
  console.log(
    "Bilingual static pages, no-JS reading, old bookmarks, keyboard, themes, search and 3 viewport sizes passed."
  );
} finally {
  await browser?.close();
  await server.close();
}
