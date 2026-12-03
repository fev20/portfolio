import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { createServer } from "vite";
import { publicProjects, publishedProjectIds, readJson } from "../scripts/site-assets.mjs";

const root = path.resolve(import.meta.dirname, "..");

test("ordinary Vite serves the public project projection and denies original source files", async t => {
  const cacheDir = await mkdtemp(path.join(os.tmpdir(), "portfolio-vite-boundary-"));
  t.after(() => rm(cacheDir, { recursive: true, force: true }));
  const dev = await createServer({
    configFile: path.join(root, "vite.config.ts"), cacheDir, logLevel: "silent",
    server: { port: 0, host: "127.0.0.1", hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true, include: [] },
  });
  t.after(() => dev.close());
  await dev.listen();
  const base = "http://127.0.0.1:" + dev.httpServer.address().port;
  const authored = readJson(path.join(root, "client/src/data/projects.json"));
  const expected = publicProjects(authored, publishedProjectIds(root));
  const http = async route => {
    const res = await fetch(base + route);
    return { status: res.status, body: await res.text() };
  };
  const adapter = await http("/src/data/projects.ts");
  assert.equal(adapter.status, 200);
  const modulePath = adapter.body.match(/from\s+["']([^"']*portfolio-public-projects)["']/)?.[1];
  assert.ok(modulePath);
  const view = await http(modulePath);
  assert.equal(view.status, 200);
  // Use boolean equality so a failing assertion never dumps the authored content.
  assert.ok(view.body.includes(JSON.stringify(expected)), "dev must serve the reviewed projection");
  for (const [caseIndex, route] of [
    "/src/data/projects.json", "/src/data/projects.json?raw",
    "/@fs/" + path.join(root, "server/protected-files/absent-fixture.json").replaceAll("\\", "/"),
    "/@fs/" + path.join(root, "server/protected-files/metadata.json").replaceAll("\\", "/"),
  ].entries()) {
    const blocked = await http(route);
    assert.ok([403, 404].includes(blocked.status), `private-route case ${caseIndex} returned HTTP ${blocked.status}`);
    assert.ok(!blocked.body.includes('"roles":'), "errors must omit the private role table");
  }
});
