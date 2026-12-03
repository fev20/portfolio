import assert from "node:assert/strict";
import { test } from "node:test";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { digest, privatePublicationMarkers, protectedProjectEntries, publicProjects, secureHtml, selectedAssets, stagePublicAssets } from "./site-assets.mjs";

test("Pages keeps public downloads and drops nested restricted filenames and labels", () => {
  const visible = { name: "Example", url: "/files/example.pdf", protection: false };
  const privateFile = { name: "Private title", url: "/files/reserved.pdf", protection: "admin" };
  const approved = new Set(["example"]);
  const p = { id: "example", files: [visible, { type: "folder", name: "Private folder", files: [privateFile] }] };
  const draft = { id: "draft", title: "Unpublished example" };
  assert.deepEqual(publicProjects([p, draft], approved), [{ id: "example", files: [visible], hasRestrictedFiles: true }]);
  assert.equal(p.files[1].files.length, 1);
  const folder = { type: "folder", name: "Upcoming", files: [] };
  assert.deepEqual(publicProjects([{ id: "example", files: [folder] }], approved), [{ id: "example", files: [folder] }]);
});

test("legacy pages project only the declared public fields at every level", () => {
  const annotation = "draft fixture annotation";
  const photo = { src: "/photo.png", alt: "Project diagram", annotation };
  const video = { sourceType: "youtube", src: "example", title: "Walkthrough", description: "Demo", thumbnail: "/cover.png", annotation };
  const file = { type: "file", name: "Slides", url: "/slides.pdf", protection: false, annotation };
  const section = { title: "Design", paragraphs: ["A decision", { annotation }], items: ["A result"], annotation };
  const project = { id: "example", title: "Example", titleEn: "Example", annotation,
    role: { annotation }, tags: ["Python", { annotation }], links: { github: "https://github.com", annotation },
    photos: ["/cover.png", photo], videos: [video], sections: [section], files: [{ type: "folder", name: "Results", files: [file], annotation }] };
  const [result] = publicProjects([project], new Set(["example"]));
  assert.equal(JSON.stringify(result).includes(annotation), false);
  assert.deepEqual(result, {
    id: "example", title: "Example", titleEn: "Example", tags: ["Python"], links: { github: "https://github.com" },
    photos: ["/cover.png", { src: "/photo.png", alt: "Project diagram" }],
    videos: [{ sourceType: "youtube", src: "example", title: "Walkthrough", description: "Demo", thumbnail: "/cover.png" }],
    sections: [{ title: "Design", paragraphs: ["A decision"], items: ["A result"] }],
    files: [{ type: "folder", name: "Results", files: [{ type: "file", name: "Slides", url: "/slides.pdf", protection: false }] }],
  });
});

test("folder restrictions apply to nested folder labels and otherwise public children", () => {
  const child = { name: "Withheld example", url: "/files/item.pdf", protection: false };
  const nested = { type: "folder", name: "Nested example", files: [child] };
  const folder = { type: "folder", name: "Private example", protection: "admin", files: [nested] };
  assert.deepEqual([...protectedProjectEntries([folder])], [folder, nested, child]);
  assert.deepEqual(publicProjects([{ id: "example", files: [folder] }], new Set(["example"])),
    [{ id: "example", files: [], hasRestrictedFiles: true }]);
});

test("public checkout works without a private catalog and a local map restores its checks", t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "portfolio-private-catalog-test-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const previous = process.env.PORTFOLIO_PRIVATE_METADATA;
  delete process.env.PORTFOLIO_PRIVATE_METADATA;
  t.after(() => {
    if (previous === undefined) delete process.env.PORTFOLIO_PRIVATE_METADATA;
    else process.env.PORTFOLIO_PRIVATE_METADATA = previous;
  });
  assert.deepEqual(privatePublicationMarkers(root, []), { names: new Set(), labels: new Set() });
  const dir = path.join(root, "server/protected-files");
  fs.mkdirSync(dir, { recursive: true });
  fs.mkdirSync(path.join(root, "scripts"));
  fs.writeFileSync(path.join(root, "scripts/public-assets.json"), '["fixture-source.bin"]');
  assert(selectedAssets(root, [], new Set()).has("fixture-source.bin"));
  const config = { version: 1, roles: { "example-only.pdf": "admin" },
    projects: { example: [{ fileName: "example-only.pdf", label: "Operator fixture label" }] },
    withheldNames: ["fixture-source.bin"] };
  fs.writeFileSync(path.join(dir, "metadata.json"), JSON.stringify(config));
  const { names, labels } = privatePublicationMarkers(root, []);
  assert.deepEqual([...names].sort(), ["example-only.pdf", "fixture-source.bin"]);
  assert.deepEqual([...labels], ["operator fixture label"]);
  assert.throws(() => selectedAssets(root, [], new Set()), /경로/);
  process.env.PORTFOLIO_PRIVATE_METADATA = path.join(root, "invalid-config.json");
  fs.writeFileSync(process.env.PORTFOLIO_PRIVATE_METADATA, "PRIVATE_FIXTURE_TEXT");
  assert.throws(() => privatePublicationMarkers(root, []), error => !error.message.includes("PRIVATE_FIXTURE_TEXT"));
});

test("bundled inline code has an exact CSP hash under either checkout line ending", () => {
  const js = "\r\n'use strict';\r\n";
  const html = secureHtml('<html><head><script>' + js + '</script></head></html>', "404.html");
  const expected = createHash("sha256").update(js.replaceAll("\r\n", "\n")).digest("base64");
  assert(html.includes("'sha256-" + expected + "'"));
  assert(!html.includes("'unsafe-eval'"));
  assert(html.indexOf("Content-Security-Policy") < html.indexOf("<script>"));
});


test("only reviewed assets are staged and renamed protected originals fail the build", t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "portfolio-assets-test-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  for (const dir of ["scripts", "shared", "client/public"]) fs.mkdirSync(path.join(root, dir), { recursive: true });
  const write = (name, value) => fs.writeFileSync(path.join(root, name), value);
  write("scripts/public-assets.json", '["sample.txt"]');
  write("shared/protected-files.json", "{}");
  write("scripts/private-asset-hashes.json", JSON.stringify([digest("reserved fixture")]));
  write("client/public/sample.txt", "ordinary fixture");
  write("client/public/unlisted.txt", "reserved fixture");
  const approved = new Set(["published"]);
  const { stage, close } = stagePublicAssets(root, [], approved);
  try {
    assert.deepEqual(fs.readdirSync(stage), ["sample.txt"]);
    assert.equal(fs.readFileSync(path.join(stage, "sample.txt"), "utf8"), "ordinary fixture");
  } finally { close(); }
  write("client/public/sample.txt", "reserved fixture");
  assert.throws(() => stagePublicAssets(root, [], approved), /무결성/);
  write("scripts/public-assets.json", '["../sample.txt"]');
  assert.throws(() => stagePublicAssets(root, [], approved), /경로/);
  write("scripts/public-assets.json", '["sample.txt"]');
  const publicPhoto = "project-media/" + "a".repeat(64) + ".png";
  const draftPhoto = "project-media/" + "b".repeat(64) + ".png";
  const rows = [{ id: "published", photos: [publicPhoto] }, { id: "draft", photos: [draftPhoto] }];
  assert.deepEqual([...selectedAssets(root, rows, approved)].sort(), ["sample.txt", publicPhoto].sort());
  rows[1].files = [{ name: "Withheld", url: "/files/sample.txt", protection: "admin" }];
  assert.throws(() => selectedAssets(root, rows, approved), /경로/);
  rows[1].files = [{ type: "folder", name: "Private example", protection: "admin", files: [
    { type: "folder", name: "Second level", files: [{ name: "Child", url: "/files/sample.txt", protection: false }] },
  ] }];
  assert.throws(() => selectedAssets(root, rows, approved), /경로/);
});
