import { createHash } from "node:crypto";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export const digest = bytes => createHash("sha256").update(bytes).digest("hex");
export const readJson = file => JSON.parse(fs.readFileSync(file, "utf8"));

export function publishedProjectIds(root) {
  return new Set(readJson(path.join(root, "client/src/data/catalog-projects.json")).map(project => project.id));
}

function textFields(record, keys) {
  const result = {};
  for (const key of keys) if (typeof record[key] === "string") result[key] = record[key];
  return result;
}

function strings(values) {
  return values.filter(value => typeof value === "string");
}

// Descendants inherit a folder's protection, including children marked public.
export function* protectedProjectEntries(entries, inherited = false) {
  for (const entry of entries) {
    const protectedHere = inherited || Boolean(entry.protection);
    if (protectedHere) yield entry;
    if (entry.type === "folder") yield* protectedProjectEntries(entry.files, protectedHere);
  }
}

// Used by build and Git checks only. A public checkout contains no private catalog.
export function privatePublicationMarkers(root, projects) {
  const names = new Set();
  const labels = new Set();
  const add = (set, value) => {
    if (typeof value === "string" && value.trim()) set.add(value.toLowerCase());
  };
  for (const project of projects) {
    for (const entry of protectedProjectEntries(project.files ?? [])) {
      add(labels, entry.name);
      if (entry.type !== "folder" && typeof entry.url === "string") {
        const pathname = new URL(entry.url, "https://local.invalid").pathname;
        add(names, decodeURIComponent(pathname.split("/").at(-1)));
      }
    }
  }
  const override = process.env.PORTFOLIO_PRIVATE_METADATA;
  const file = override || path.join(root, "server/protected-files/metadata.json");
  try {
    const stat = fs.lstatSync(file);
    if (!stat.isFile() || stat.size > 2 * 1024 * 1024) throw new Error();
    const config = readJson(file);
    const map = value => value !== null && typeof value === "object" && !Array.isArray(value);
    if (config.version !== 1 || !map(config.roles) || !map(config.projects) ||
        (config.withheldNames !== undefined && !Array.isArray(config.withheldNames))) throw new Error();
    for (const name of Object.keys(config.roles)) add(names, name);
    for (const name of config.withheldNames ?? []) add(names, name);
    for (const entries of Object.values(config.projects)) {
      if (!Array.isArray(entries)) throw new Error();
      for (const entry of entries) {
        if (!map(entry) || typeof entry.fileName !== "string" || typeof entry.label !== "string") throw new Error();
        add(names, entry.fileName);
        add(labels, entry.label);
      }
    }
  } catch (error) {
    if (override || error.code !== "ENOENT") throw new Error("운영자 전용 자료 목록을 읽거나 검증할 수 없습니다.");
  }
  return { names, labels };
}

export function publicProjects(projects, allowedIds) {
  return projects.filter(project => allowedIds.has(project.id)).map(project => {
    let hidden = false;
    function visible(entries) {
      return entries.flatMap(entry => {
        if (entry.protection) { hidden = true; return []; }
        if (entry.type === "folder") {
          const files = visible(entry.files);
          return files.length || entry.files.length === 0 ? [{ ...textFields(entry, ["name"]), type: "folder", files }] : [];
        }
        if (entry.type !== undefined && entry.type !== "file") return [];
        const file = textFields(entry, ["name", "url", "type"]);
        if (entry.protection === false) file.protection = false;
        return [file];
      });
    }
    const result = textFields(project, [
      "id", "number", "category", "title", "description", "titleEn", "descriptionEn",
      "color", "organization", "role", "period", "status",
    ]);
    if (Array.isArray(project.tags)) result.tags = strings(project.tags);
    if (project.links) result.links = textFields(project.links, ["site", "github", "report"]);
    if (Array.isArray(project.files)) result.files = visible(project.files);
    if (hidden || typeof project.hasRestrictedFiles === "boolean") result.hasRestrictedFiles = hidden || project.hasRestrictedFiles;
    if (Array.isArray(project.photos)) {
      result.photos = project.photos.flatMap(photo => typeof photo === "string" ? [photo] :
        typeof photo?.src === "string" ? [textFields(photo, ["src", "alt"])] : []);
    }
    if (Array.isArray(project.videos)) {
      result.videos = project.videos.filter(video => video?.sourceType === "file" || video?.sourceType === "youtube")
        .map(video => textFields(video, ["sourceType", "src", "title", "description", "thumbnail"]));
    }
    if (Array.isArray(project.sections)) {
      result.sections = project.sections.filter(section => typeof section?.title === "string").map(section => {
        const pageSection = { title: section.title };
        if (Array.isArray(section.paragraphs)) pageSection.paragraphs = strings(section.paragraphs);
        if (Array.isArray(section.items)) pageSection.items = strings(section.items);
        return pageSection;
      });
    }
    return result;
  });
}

export function selectedAssets(root, projects, allowedIds = publishedProjectIds(root)) {
  const selected = new Set(readJson(path.join(root, "scripts/public-assets.json")));
  const media = /^\/?(project-media\/[a-f0-9]{64}\.(?:png|jpg|webp|gif|mp4|webm))$/;
  const publicView = publicProjects(projects, allowedIds);
  const localRefs = new Set();
  function collectDownload(entries) {
    for (const entry of entries) {
      if (entry.type === "folder") collectDownload(entry.files);
      else if (typeof entry.url === "string") localRefs.add(entry.url);
    }
  }
  for (const project of publicView) {
    collectDownload(project.files ?? []);
    const refs = [
      ...(project.photos ?? []).map(p => typeof p === "string" ? p : p.src),
      ...(project.videos ?? []).flatMap(v => [v.src, v.thumbnail]),
    ];
    for (const ref of refs) {
      const match = typeof ref === "string" && media.exec(ref);
      if (match) selected.add(match[1]);
      if (ref && !/^https?:/i.test(ref)) localRefs.add(ref);
    }
  }
  for (const ref of localRefs) {
    const url = new URL(ref, "https://local.invalid/");
    if (url.origin === "https://local.invalid" && !selected.has(decodeURIComponent(url.pathname.slice(1)))) {
      throw new Error("공개 프로젝트가 배포 목록에 없는 자료를 참조합니다. 먼저 자료의 공개 범위를 검토하세요.");
    }
  }
  const { names: denyNames } = privatePublicationMarkers(root, projects);
  for (const asset of selected) {
    if (asset.split("/").some(part => !/^[\w-][\w.-]*$/.test(part)) ||
        denyNames.has(path.posix.basename(asset).toLowerCase())) {
      throw new Error("공개 파일 목록에 허용되지 않는 경로가 있습니다.");
    }
  }
  return selected;
}

export function secureHtml(html, page, apiOrigin = "") {
  if (/http-equiv=["']Content-Security-Policy["']/i.test(html)) return html;
  // Inline scripts below are restricted to the reviewed, bundled HTML templates.
  const hashes = [...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
    .filter(([, attrs]) => !/\bsrc=|application\/json/i.test(attrs))
    .map(([, , js]) => "'sha256-" + createHash("sha256").update(js.replace(/\r\n?/g, "\n")).digest("base64") + "'");
  const main = page === "index.html";
  const directives = [
    "default-src 'none'", ["script-src", "'self'", ...hashes].join(" "),
    "style-src 'self' 'unsafe-inline'" + (main ? " https://fonts.googleapis.com" : ""),
    "img-src 'self' data:" + (main ? " https:" : ""),
    "base-uri 'none'", "object-src 'none'", "form-action 'none'",
    main ? "frame-src 'self' https://www.youtube-nocookie.com" : "frame-src 'none'",
    main ? "font-src 'self' https://fonts.gstatic.com https://cdn.jsdelivr.net" : "font-src 'self'",
    main ? "media-src 'self' https:" : "media-src 'none'",
    main ? "connect-src 'self'" + (apiOrigin ? " " + apiOrigin : "") : "connect-src 'none'",
  ];
  return html.replace(/<head(?:\s[^>]*)?>/i, tag => tag +
    '\n<meta http-equiv="Content-Security-Policy" content="' + directives.join("; ") + '">' +
    '\n<meta name="referrer" content="strict-origin-when-cross-origin">');
}

export function stagePublicAssets(root, projects, allowedIds = publishedProjectIds(root)) {
  const source = fs.realpathSync(path.join(root, "client/public"));
  const denied = new Set(readJson(path.join(root, "scripts/private-asset-hashes.json")));
  const stage = fs.mkdtempSync(path.join(os.tmpdir(), "portfolio-public-"));
  const close = () => fs.rmSync(stage, { recursive: true, force: true });
  try {
    for (const name of selectedAssets(root, projects, allowedIds)) {
      const file = path.join(source, name);
      if (fs.realpathSync(file) !== file || !fs.lstatSync(file).isFile()) {
        throw new Error("공개 자료는 지정한 위치에 있는 일반 파일이어야 합니다.");
      }
      const bytes = fs.readFileSync(file);
      const hash = digest(bytes);
      if (denied.has(hash) || (name.startsWith("project-media/") && !name.includes("/" + hash + "."))) {
        throw new Error("보호 자료 또는 미디어 무결성 검사에 실패했습니다.");
      }
      const target = path.join(stage, name);
      fs.mkdirSync(path.dirname(target), { recursive: true });
      if (name.endsWith(".html")) fs.writeFileSync(target, secureHtml(bytes.toString("utf8"), name));
      else fs.writeFileSync(target, bytes);
    }
    return { stage, close };
  } catch (error) {
    close();
    throw error;
  }
}
