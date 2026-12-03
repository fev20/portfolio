import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { mkdir, mkdtemp, readdir, readFile, rm, rmdir, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import bcrypt from "bcryptjs";
import { readPrivateMetadata, validatePrivateMetadata } from "./file-metadata.js";
import { buildPrivateFileIndex } from "./build-file-index.mjs";

test("a clean optional build emits an empty private index outside its public files", async t => {
  const fixture = await mkdtemp(path.join(os.tmpdir(), "portfolio-empty-build-"));
  t.after(() => rm(fixture, { recursive: true, force: true }));
  await mkdir(path.join(fixture, "client/src/data"), { recursive: true });
  await mkdir(path.join(fixture, "dist/public"), { recursive: true });
  await writeFile(path.join(fixture, "client/src/data/catalog-projects.json"), '[{"id":"fixture"}]');
  buildPrivateFileIndex(fixture, "");
  assert.deepEqual(JSON.parse(await readFile(path.join(fixture, "dist/project-file-index.json"), "utf8")), {
    version: 1, roles: {}, projects: {},
  });
  assert.deepEqual(await readdir(path.join(fixture, "dist/public")), []);
  assert.throws(() => buildPrivateFileIndex(fixture, path.join(fixture, "missing.json")));
});

test("private metadata fails closed and excludes unpublished grants and operator notes", () => {
  const source = { version: 1, withheldNames: ["operator-only.fixture"], roles: {
    "fixture-member.pdf": "whs", "fixture-draft.pdf": "admin",
  }, projects: {
    fixture: [{ fileName: "fixture-member.pdf", label: "Published fixture", note: "private notes" }],
    draft: [{ fileName: "fixture-draft.pdf", label: "Unpublished fixture" }],
  } };
  const ids = new Set(["fixture"]);
  assert.equal(JSON.stringify(validatePrivateMetadata(source, ids)), JSON.stringify({
    version: 1, roles: { "fixture-member.pdf": "whs" },
    projects: { fixture: [{ fileName: "fixture-member.pdf", label: "Published fixture" }] },
  }));
  for (const roles of [
    { ...source.roles, "metadata.json": "admin" }, { ...source.roles, "folder/sample.pdf": "admin" },
    { ...source.roles, "FIXTURE-MEMBER.PDF": "admin" }, { ...source.roles, "fixture-member.pdf": "guest" }, {},
  ]) assert.throws(() => validatePrivateMetadata({ ...source, roles }, ids));
});

test("API enforces role, file, origin and login limits using a private fixture", async t => {
  const fixtureDir = await mkdtemp(
    path.join(os.tmpdir(), "portfolio-api-test-")
  );
  const material = Buffer.from("synthetic file for access control test");
  const password = randomBytes(24).toString("hex");
  const hash = await bcrypt.hash(password, 4);
  const origin = "https://portfolio.example.invalid";
  const env = {
    NODE_ENV: "production",
    JWT_SECRET: randomBytes(32).toString("hex"),
    ADMIN_PASSWORD_HASH: hash,
    SEKURITY_PASSWORD_HASH: hash,
    WHS_PASSWORD_HASH: hash,
    CORS_ORIGINS: origin,
    TRUSTED_PROXY_CIDRS: "",
    PROTECTED_FILES_DIR: fixtureDir,
    PORTFOLIO_PRIVATE_METADATA: path.join(fixtureDir, "metadata.json"),
  };
  const previous = Object.fromEntries(
    Object.keys(env).map(key => [key, process.env[key]])
  );
  Object.assign(process.env, env);
  t.after(async () => {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
    await rm(path.join(fixtureDir, "fixture-member.pdf"), { force: true });
  });
  await writeFile(path.join(fixtureDir, "fixture-member.pdf"), material);
  const { createPortfolioApp } = await import("./index.js");
  const publicDir = path.join(fixtureDir, "public");
  await mkdir(publicDir);
  const privateIndex = path.join(fixtureDir, "metadata.json");
  const publicIds = new Set(["fixture"]);
  assert.deepEqual(Object.keys(readPrivateMetadata(privateIndex, publicIds, true).roles), []);
  assert.throws(() => readPrivateMetadata(privateIndex, publicIds, false));
  await writeFile(privateIndex, "invalid fixture data");
  assert.throws(() => readPrivateMetadata(privateIndex, publicIds, true), error =>
    error instanceof Error && !error.message.includes("invalid fixture data"));
  await writeFile(privateIndex, JSON.stringify({
    version: 1, roles: { "fixture-member.pdf": "sekurity" }, projects: {
      fixture: [{ fileName: "fixture-member.pdf", label: "Synthetic authorized title" }],
    },
  }));
  await writeFile(path.join(publicDir, "sample.pdf"), "%PDF-1.4 synthetic");
  t.after(async () => {
    await rm(path.join(publicDir, "sample.pdf"));
    await rm(privateIndex);
    await rmdir(publicDir);
    await rmdir(fixtureDir);
  });
  const server = createServer(createPortfolioApp(publicDir, publicIds));
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", resolve);
  });
  t.after(
    () =>
      new Promise<void>((resolve, reject) =>
        server.close(err => (err ? reject(err) : resolve()))
      )
  );
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const login = (
    username: string,
    supplied: string,
    extra: Record<string, string> = {}
  ) =>
    fetch(base + "/api/login", {
      method: "POST",
      headers: { origin, "content-type": "application/json", ...extra },
      body: JSON.stringify({ username, password: supplied }),
    });
  const file = (name: string, cookie?: string) =>
    fetch(base + "/api/files/" + name, {
      headers: cookie ? { cookie, origin } : {},
    });
  const list = (id: string, cookie?: string) => fetch(base + "/api/projects/" + id + "/files", {
    headers: cookie ? { cookie, origin } : {},
  });
  const preview = await fetch(base + "/sample.pdf", { method: "HEAD" });
  assert.equal(preview.status, 200);
  assert.equal(preview.headers.get("X-Frame-Options"), "SAMEORIGIN");
  assert.match(preview.headers.get("Content-Security-Policy") ?? "", /frame-ancestors 'self'/);
  const unauthorized = await file("fixture-member.pdf");
  assert.equal(unauthorized.status, 401);
  assert.equal(unauthorized.headers.get("X-Frame-Options"), "DENY");
  assert.equal((await file("outside.pdf")).status, 401);
  const [restrictedPublic, missingPublic] = await Promise.all([
    fetch(base + "/files/fixture-member.pdf"), fetch(base + "/files/nonexistent-fixture.pdf"),
  ]);
  assert.equal(restrictedPublic.status, 404);
  assert.equal(missingPublic.status, 404);
  assert.equal(await restrictedPublic.text(), await missingPublic.text());
  const anonymousList = await list("fixture");
  assert.equal(anonymousList.status, 401);
  assert.equal((await anonymousList.text()).includes("Synthetic"), false);
  const allowed = await login("sekurity", password);
  assert.equal(allowed.status, 200);
  const session = allowed.headers.get("set-cookie")!;
  assert.ok(
    /HttpOnly/.test(session) &&
      /Secure/.test(session) &&
      /SameSite=None/.test(session)
  );
  const cookie = session.split(";")[0];
  const memberList = await list("fixture", cookie);
  assert.equal(memberList.status, 200);
  assert.equal(memberList.headers.get("Cache-Control"), "private, no-store");
  assert.deepEqual(await memberList.json(), [
    { name: "Synthetic authorized title", url: "/files/fixture-member.pdf", protection: "sekurity" },
  ]);
  assert.equal((await list("unpublished", cookie)).status, 404);
  const memberFile = await file("fixture-member.pdf", cookie);
  assert.equal(memberFile.status, 200);
  assert.ok(material.equals(Buffer.from(await memberFile.arrayBuffer())));
  assert.equal(memberFile.headers.get("Cache-Control"), "private, no-store");
  const other = await login("whs", password);
  assert.deepEqual(await (await list("fixture", other.headers.get("set-cookie")!.split(";")[0])).json(), []);
  assert.equal(
    (
      await file(
        "fixture-member.pdf",
        other.headers.get("set-cookie")!.split(";")[0]
      )
    ).status,
    403
  );
  const admin = await login("admin", password);
  assert.equal((await file("metadata.json", admin.headers.get("set-cookie")!.split(";")[0])).status, 404);
  assert.equal((await (await list("fixture", admin.headers.get("set-cookie")!.split(";")[0])).json()).length, 1);
  assert.equal(
    (await file("outside.pdf", admin.headers.get("set-cookie")!.split(";")[0]))
      .status,
    404
  );
  assert.equal((await file("constructor", cookie)).status, 404);
  assert.equal(
    (await fetch(base + "/api/logout", { method: "POST", headers: { cookie } }))
      .status,
    403
  );
  assert.equal(
    (
      await fetch(base + "/api/logout", {
        method: "POST",
        headers: { cookie, origin: "https://elsewhere.example.invalid" },
      })
    ).status,
    403
  );
  const logout = await fetch(base + "/api/logout", {
    method: "POST",
    headers: { cookie, origin },
  });
  assert.equal(logout.status, 204);
  assert.ok(logout.headers.get("set-cookie")?.includes("Expires="));
  for (let attempt = 0; attempt < 5; attempt++) {
    assert.equal(
      (
        await login("sekurity", "", {
          "x-forwarded-for": `192.0.2.${attempt + 1}`,
        })
      ).status,
      401
    );
  }
  assert.equal(
    (await login("sekurity", password, { "x-forwarded-for": "192.0.2.20" }))
      .status,
    429
  );
});
