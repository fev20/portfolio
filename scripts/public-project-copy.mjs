import { readFileSync } from "node:fs";
import publicationList from "../client/src/data/catalog-projects.json" with { type: "json" };
import downloads from "../client/src/data/catalog-downloads.json" with { type: "json" };
import releasedAssets from "./public-assets.json" with { type: "json" };

function hasPublicFile(entries, href) {
  return entries.some(entry => {
    if (entry.protection) return false;
    if (entry.type === "folder") return hasPublicFile(entry.files, href);
    return entry.protection === false && entry.url === href;
  });
}

export function selectPublicProjectCopy(rows) {
  const approved = new Map(publicationList.map(record => [record.id, record]));
  const copy = Object.create(null);
  for (const row of rows) {
    const record = approved.get(row.id);
    if (!record) continue;
    if (copy[row.id]) throw new Error("Duplicate published project ID: " + row.id);
    for (const key of ["title", "description", "titleEn", "descriptionEn"]) {
      if (typeof row[key] !== "string" || !row[key].trim()) {
        throw new Error("Missing " + key + " for published project " + row.id);
      }
    }
    copy[row.id] = {
      title: { ko: row.title, en: row.titleEn },
      summary: { ko: row.description, en: row.descriptionEn },
    };
    const site = row.links?.site;
    if (record.category === "web" && typeof site === "string" && site.startsWith("https://")) {
      copy[row.id].siteHref = site;
    }
    for (const entry of downloads.filter(item => item.owner === row.id)) {
      if (!hasPublicFile(row.files ?? [], entry.href)) throw new Error("Download publication no longer agrees with the project file permissions");
    }
  }
  for (const id of approved.keys()) if (!copy[id]) throw new Error("Missing published project " + id);
  for (const entry of downloads) {
    if (!releasedAssets.includes(entry.href.slice(1))) throw new Error("Download is outside the public asset manifest");
  }
  return copy;
}

export function readPublicProjectCopy(filename) {
  return selectPublicProjectCopy(JSON.parse(readFileSync(filename, "utf8")));
}
