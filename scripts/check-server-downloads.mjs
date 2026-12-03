import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import bcrypt from "bcryptjs";
import { publishedProjectIds, readJson } from "./site-assets.mjs";

const root = path.resolve(import.meta.dirname, "..");
const publicDir = path.resolve(process.argv[2] || path.join(root, "dist/public"));
const { chromium } = createRequire(path.join(root, "tools/source-code-atlas/package.json"))("playwright-core");
const executablePath = process.env.ATLAS_CHROME || [
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe", "/usr/bin/google-chrome", "/usr/bin/chromium",
].find(existsSync);
const fixtureDir = await mkdtemp(path.join(os.tmpdir(), "portfolio-download-ui-"));
let server, browser;
try {
  const passphrase = randomBytes(24).toString("hex");
  const hash = await bcrypt.hash(passphrase, 4);
  Object.assign(process.env, {
    NODE_ENV: "test", JWT_SECRET: randomBytes(32).toString("hex"),
    ADMIN_PASSWORD_HASH: hash, SEKURITY_PASSWORD_HASH: hash, WHS_PASSWORD_HASH: hash,
    PROTECTED_FILES_DIR: fixtureDir,
  });
  const projects = readJson(path.join(root, "client/src/data/projects.json"));
  const publicIds = publishedProjectIds(root);
  const id = projects.find(project => publicIds.has(project.id) && project.hasRestrictedFiles)?.id;
  assert.ok(id, "A public project must offer the restricted-material inquiry");
  const syntheticFile = { fileName: "fixture-ui.pdf", label: "Synthetic download.pdf" };
  const bytes = Buffer.from("Synthetic portfolio download fixture");
  const privateIndex = path.join(fixtureDir, "metadata.json");
  process.env.PORTFOLIO_PRIVATE_METADATA = privateIndex;
  await writeFile(privateIndex, JSON.stringify({
    version: 1, roles: { [syntheticFile.fileName]: "admin" }, projects: { [id]: [syntheticFile] },
  }));
  await writeFile(path.join(fixtureDir, syntheticFile.fileName), bytes);
  const { createPortfolioApp } = await import(pathToFileURL(path.join(publicDir, "..", "index.js")).href);
  server = createServer(createPortfolioApp(publicDir));
  await new Promise((resolve, reject) => server.once("error", reject).listen(0, "127.0.0.1", resolve));
  browser = await chromium.launch({ executablePath, headless: true, args: ["--no-sandbox"] });
  const page = await browser.newPage({ acceptDownloads: true });
  const origin = "http://127.0.0.1:" + server.address().port;
  await page.route("**/*", route => route.request().url().startsWith(origin + "/") ? route.continue() : route.abort());
  await page.goto(origin + "/projects/" + encodeURIComponent(id) + "/");
  assert.equal(await page.getByText(syntheticFile.label).count(), 0);
  await page.getByRole("button", { name: "내 계정의 자료 확인" }).click();
  await page.getByRole("button", { name: /계정 선택/ }).click();
  await page.getByRole("button", { name: /admin.*관리자/ }).click();
  await page.locator('input[type="password"]').fill(passphrase);
  await page.getByRole("button", { name: "로그인", exact: true }).click();
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    page.getByRole("button", { name: new RegExp(syntheticFile.label) }).click(),
  ]);
  assert.equal(download.suggestedFilename(), syntheticFile.label);
  assert.ok(bytes.equals(await readFile(await download.path())));
  console.log("Optional Express UI confirmed anonymous login, role-filtered listing and authorized fixture bytes.");
} finally {
  await browser?.close();
  if (server) await new Promise(resolve => server.close(resolve));
  await rm(fixtureDir, { recursive: true, force: true });
}
