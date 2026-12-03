import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { preview } from "vite";
import { checkAiDemo } from "./check-ai-demo.mjs";

const root = path.resolve(import.meta.dirname, "..");
const { chromium } = createRequire(path.join(root, "tools/source-code-atlas/package.json"))("playwright-core");
const executablePath = process.env.ATLAS_CHROME || [
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome", "/usr/bin/chromium",
].find(existsSync);
const server = await preview({
  configFile: false, root, appType: "mpa", logLevel: "error",
  build: { outDir: path.join(root, "dist/public") }, preview: { host: "127.0.0.1", port: 0 },
});
const origin = "http://127.0.0.1:" + server.httpServer.address().port;
let browser;

async function contrast(page, foreground, background) {
  return page.evaluate(([fg, bg]) => {
    function luminance(color) {
      const rgb = color.match(/[\d.]+/g).slice(0, 3).map(value => {
        const n = Number(value) / 255;
        return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
      });
      return rgb[0] * 0.2126 + rgb[1] * 0.7152 + rgb[2] * 0.0722;
    }
    const a = luminance(getComputedStyle(document.querySelector(fg)).color);
    const b = luminance(getComputedStyle(document.querySelector(bg)).backgroundColor);
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  }, [foreground, background]);
}

async function checkCalendar(page) {
  const count = await page.locator("#active-events > li").count();
  assert(count > 0);
  await page.locator("#add-event").click();
  const form = page.locator("#editor-form");
  await form.locator("[name=title]").fill("Calendar <fixture>");
  await form.locator("[name=start]").fill("2027-04-21");
  await form.locator("[name=end]").fill("2027-04-14");
  await form.locator("[type=submit]").click();
  assert(await page.locator("#editor").isVisible());
  assert.equal(await page.locator("#active-events > li").count(), count);
  await form.locator("[name=end]").fill("2027-04-23");
  await form.locator("[type=submit]").click();
  await page.locator("#active-events").getByText("Calendar <fixture>", { exact: true }).waitFor();
  assert.equal(await page.locator("fixture").count(), 0);
  await page.locator("#next").click();
  await page.locator("#reference-month").click();
  await page.locator("#reset").click();
  assert.equal(await page.locator("#active-events > li").count(), count);
  assert.equal(await page.locator("#demo-day").inputValue(), "10");
}

async function checkMoa(page) {
  const search = page.locator("#search");
  const count = await page.locator("#records button").count();
  await search.fill("조명");
  await page.locator("#reader").getByText("조명 점검", { exact: true }).waitFor();
  await search.fill("<absent-fixture>");
  assert.equal(await page.locator("#records button").count(), 0);
  assert.equal(await page.locator("absent-fixture").count(), 0);
  await page.locator("#add-note").click();
  assert.equal(await page.locator("#records button").count(), count + 1);
  await page.locator("#reset").click();
  assert.equal(await page.locator("#records button").count(), count);
}

async function checkRiscv(page) {
  await page.locator("#step").click();
  assert.equal(await page.locator("#count").innerText(), "1");
  for (const [program, expected] of Object.entries({ sum: 21, stack: 29, copy: 6, edges: 42 })) {
    await page.locator("#program").selectOption(program);
    await page.locator("#reset").click();
    assert.equal(await page.locator("#count").innerText(), "0");
    await page.locator("#run").click();
    await page.waitForFunction(value => document.querySelector("#exit")?.textContent === String(value), expected);
    assert(await page.locator("#step").isDisabled());
  }
  await page.locator("#reset").click();
  assert(await page.locator("#step").isEnabled());
}

async function checkRrip(page) {
  assert(await page.locator("#prev").isDisabled());
  await page.locator("#next").click();
  assert.equal(await page.locator("#step").inputValue(), "1");
  await page.locator("#step").fill("10");
  assert(await page.locator("#next").isDisabled());
  assert.equal(await page.locator("#states tr").count(), 3);
  await page.locator("#step").fill("0");
  assert(await page.locator("#prev").isDisabled());
  const download = page.waitForEvent("download");
  await page.locator("a[download]").click();
  assert.equal((await download).suggestedFilename(), "RRIP_Reproduction_Source.zip");
}

async function checkAtlas(page) {
  await page.locator("#open-example").click();
  await page.locator("#project-title").getByText(/add-trailing-comma/).waitFor();
  await page.getByRole("searchbox").fill("missing_function_fixture");
  assert.equal(await page.locator("#results .result").count(), 0);
  await page.locator("#folder").setInputFiles(path.join(root, "tools/source-code-atlas/tests/fixtures/local-project"));
  await page.locator("#project-title").getByText(/local-project/).waitFor();
  await page.getByRole("searchbox").fill("main");
  assert(await page.locator("#results .result").count() > 0);
  await page.reload();
  assert(await page.locator("#workspace").isHidden());
}

try {
  browser = await chromium.launch({ executablePath, headless: true });
  const context = await browser.newContext({ colorScheme: "light", reducedMotion: "reduce", serviceWorkers: "block" });
  const page = await context.newPage();
  page.setDefaultTimeout(12000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.name));
  const violations = [];
  const unexpected = [];
  let checkingReturn = false;
  await page.exposeFunction("noteToolViolation", directive => violations.push(directive));
  await page.addInitScript(() => document.addEventListener("securitypolicyviolation", e => window.noteToolViolation(e.effectiveDirective)));
  await context.route("**/*", route => {
    const req = route.request(), url = new URL(req.url());
    if (checkingReturn && url.origin !== origin && req.method() === "GET") return route.abort();
    if (url.origin !== origin || req.method() !== "GET" || req.postData() !== null) {
      unexpected.push(req.method()); return route.abort();
    }
    return route.continue();
  });
  const routes = {
    "ai-demo": checkAiDemo, "source-code-atlas": checkAtlas, "riscv-lab": checkRiscv,
    "rrip-reproduction": checkRrip, "deadline-calendar": checkCalendar, "moa-demo": checkMoa,
  };
  for (const [route, check] of Object.entries(routes)) {
    await page.setViewportSize({ width: 1440, height: 950 });
    await page.goto(origin + "/" + route + "/?lang=en");
    const bar = page.locator(".tool-nav");
    await bar.getByText("Tool interface in Korean").waitFor();
    assert.equal(await bar.getByRole("link").getAttribute("href"), "/en/tools/");
    const theme = bar.getByRole("button", { name: "Dark theme" });
    await theme.click();
    assert.equal(await page.locator("html").getAttribute("data-theme"), "dark");
    await page.reload();
    assert.equal(await theme.getAttribute("aria-pressed"), "true");
    assert(await contrast(page, ".tool-nav a", ".tool-nav") >= 4.5);
    if (route === "ai-demo") assert(await contrast(page, ".hero h2", ".hero") >= 3);
    await theme.click();
    assert(await contrast(page, ".tool-nav a", ".tool-nav") >= 4.5);
    await check(page);
    for (const width of [320, 768]) {
      await page.setViewportSize({ width, height: 844 });
      assert.equal(await bar.evaluate(el => el.getBoundingClientRect().right <= innerWidth), true, route + " navigation width");
    }
    checkingReturn = true;
    await bar.getByRole("link").click();
    await page.waitForURL(origin + "/en/tools/");
    await page.locator("h1").first().waitFor();
    checkingReturn = false;
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(origin + "/" + route + "/");
    assert.equal(await bar.getByRole("link").getAttribute("href"), "/tools/");
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, route + " mobile overflow");
    await bar.getByRole("link").focus();
    assert(await bar.getByRole("link").evaluate(el => el === document.activeElement));
    assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior), "auto");
    checkingReturn = true;
    await bar.getByRole("link").click();
    await page.waitForURL(origin + "/tools/");
    await page.locator("h1").first().waitFor();
    checkingReturn = false;
    console.log(route + " controls, shared navigation and mobile checks passed.");
  }
  assert.deepEqual(errors, []); assert.deepEqual(violations, []); assert.deepEqual(unexpected, []);
} finally {
  await browser?.close();
  await server.close();
}
