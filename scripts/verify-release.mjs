import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { digest, privatePublicationMarkers, readJson, selectedAssets } from "./site-assets.mjs";

const options = process.argv.slice(2);
assert(options.length === 0 || (options.length === 1 && options[0] === "--server-client"), "Unknown release verification mode");
const pages = options.length === 0;
const { releaseRoutes } = await import("./page-routes.mjs");
const generated = (await releaseRoutes()).files;
const root = path.resolve(import.meta.dirname, "..");
const out = path.join(root, "dist/public");
const legacyRoleTemplate = path.join(root, "shared/protected-files.json");
if (fs.existsSync(legacyRoleTemplate)) {
  assert(/^\s*\{\s*\}\s*$/.test(fs.readFileSync(legacyRoleTemplate, "utf8")), "공개 역할 템플릿에 비공개 자료 설정이 있습니다.");
}
const projects = readJson(path.join(root, "client/src/data/projects.json"));
const selected = selectedAssets(root, projects);
const { names: privateNames, labels: privateLabels } = privatePublicationMarkers(root, projects);
function containsMarker(text, markers) {
  for (const marker of markers) {
    if (text.includes(marker) || text.includes(encodeURIComponent(marker).toLowerCase())) return true;
  }
  return false;
}
const privateBytes = new Set(readJson(path.join(root, "scripts/private-asset-hashes.json")));
const credential = /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----|(?:gh[pousr]_[A-Za-z0-9]{34,}|github_pat_[A-Za-z0-9_]{40,}|AKIA[A-Z0-9]{16}|sk-proj-[A-Za-z0-9_-]{32,})/;
const bundle = /^assets\/[\w-]+-[\w-]{8,}\.(?:css|js)$/;
const found = new Set();
let htmlCount = 0;
function inspect(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    const name = path.relative(out, file).split(path.sep).join("/");
    assert(!entry.isSymbolicLink(), "배포 디렉터리에 링크가 있습니다.");
    if (entry.isDirectory()) { inspect(file); continue; }
    assert(entry.isFile() && (generated.has(name) || selected.has(name) || bundle.test(name)), "배포 목록에 승인되지 않은 파일이 있습니다.");
    if (pages) assert(!/^assets\/login(?:-[\w-]+)?\.(js|css)$/i.test(name), "정적 배포에 로그인 폼 번들이 있습니다.");
    const bytes = fs.readFileSync(file);
    assert(!privateBytes.has(digest(bytes)), "배포 파일이 보호 원본과 동일합니다.");
    if (/\.(?:html|css|js|json|txt|svg|xml)$/i.test(name)) {
      const text = bytes.toString("utf8");
      assert(!credential.test(text), "배포 텍스트에서 자격 증명 패턴이 검출되었습니다.");
      assert(!/sourceMappingURL\s*=|private-editor-preview|__manus__\/logs|portfolio-8ihh\.onrender\.com/.test(text), "관리 또는 디버그 자료가 공개 파일에 있습니다.");
      if (pages && /^assets\/.*\.js$/.test(name)) {
        assert(!/["'`]\/api\/(?:login|verify|logout)["'`]|["']current-password["']/.test(text), "정적 앱 번들에 로그인 처리 코드가 있습니다.");
      }
      const lower = (name.endsWith(".json") ? JSON.stringify(JSON.parse(text)) : text).toLowerCase();
      assert(!containsMarker(lower, privateNames), "보호 파일명이 공개 목록 또는 번들에 있습니다.");
      if (/\.(?:json|xml|html|js)$/.test(name)) {
        assert(!containsMarker(lower, privateLabels), "보호 자료 제목이 배포 본문 또는 색인에 있습니다.");
      }
      if (name.endsWith(".html")) {
        const policy = text.match(/<meta\s+http-equiv="Content-Security-Policy"\s+content="([^"]+)"/i);
        assert(policy && policy.index < text.search(/<(?:script|style|link)\b/i), "리소스보다 앞에 CSP가 필요합니다.");
        const script = policy[1].split(";").find(d => d.trim().startsWith("script-src "));
        assert(script && !/unsafe-inline|unsafe-eval|\*/.test(script), "스크립트 정책을 검토하세요.");
        htmlCount++;
      }
    }
    found.add(name);
  }
}
inspect(out);
for (const name of [...generated, ...selected]) assert(found.has(name), "승인한 공개 파일이 빠졌습니다.");
const tracked = execFileSync("git", ["ls-files", "-z"], { cwd: root, encoding: "utf8" }).split("\0").filter(Boolean);
// These two public-source files are intentionally absent from the website.
const sourceOnly = new Set([".gitkeep", "Security_concept.png"]);
for (const name of tracked) {
  assert(!containsMarker(name.toLowerCase(), privateNames), "Git 추적 경로에 보호 파일명이 있습니다.");
  if (name.startsWith("client/public/")) {
    const asset = name.slice("client/public/".length);
    assert(selected.has(asset) || sourceOnly.has(asset), "공개 Git에 승인 목록 밖의 자료가 있습니다.");
  }
  assert(!/(?:^|\/)(?:\.env(?:$|\.(?!example$))|\.manus-logs\/|local-editor\/|protected-files\/)/i.test(name),
    "Git 추적 대상에 비공개 파일이 있습니다.");
  // Run before commit as well as in a clean checkout. Deleted paths have no worktree bytes.
  const file = path.join(root, name);
  if (!fs.existsSync(file)) continue;
  const bytes = fs.readFileSync(file);
  assert(!privateBytes.has(digest(bytes)), "Git에 보호 원본과 동일한 파일이 있습니다.");
  if (!bytes.subarray(0, 8192).includes(0) && bytes.length < 5_000_000) {
    const text = bytes.toString("utf8");
    assert(!credential.test(text), "Git 파일에서 자격 증명 패턴이 검출되었습니다.");
    const lower = text.toLowerCase();
    assert(!containsMarker(lower, privateNames) && !containsMarker(lower, privateLabels),
      "공개 Git 텍스트에 보호 자료의 파일명 또는 제목이 있습니다.");
  }
}
console.log((pages ? "Pages" : "서버 웹 클라이언트") + " 공개 파일 " + found.size + "개, CSP HTML " + htmlCount + "개, 보호 원본 지문 " + privateBytes.size + "개, Git 추적 경로 검사 완료");
