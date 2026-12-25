import path from "node:path";
import { describe, expect, it } from "vitest";
import { readPublicProjectCopy, selectPublicProjectCopy } from "../../../scripts/public-project-copy.mjs";
import { getCatalog } from "./catalog.mjs";
import metadata from "./catalog-projects.json";
import downloads from "./catalog-downloads.json";

function fixtures() {
  return metadata.map(project => ({
    id: project.id,
    title: "공개 제목", description: "공개 소개", titleEn: "Public title", descriptionEn: "Public summary",
    files: downloads.filter(item => item.owner === project.id).map(item => ({ protection: false, url: item.href })),
  }));
}

describe("public portfolio catalog", () => {
  it("publishes revised titles from approved records and excludes unlisted data", () => {
    const rows = fixtures();
    rows[0].title = "바뀐 제목";
    const data = selectPublicProjectCopy([...rows, { ...rows[0], id: "unpublished-fixture", title: "INTERNAL_FIXTURE" }]);
    expect(data[rows[0].id].title.ko).toBe("바뀐 제목");
    expect(JSON.stringify(data).includes("INTERNAL_FIXTURE")).toBe(false);
    expect("files" in data[rows[0].id]).toBe(false);
  });

  it("blocks stale download publication after a file's visibility changes", () => {
    const rows = fixtures();
    const owner = rows.find(item => item.files.length)!;
    owner.files[0].protection = true;
    expect(() => selectPublicProjectCopy(rows)).toThrow("permissions");
  });

  it("keeps the chosen home projects in order and the full collection linked to published cases", () => {
    for (const locale of ["ko", "en"] as const) {
      const catalog = getCatalog(locale);
      expect(catalog.homeFeatured.map(work => work.id)).toEqual(["homecam-doom", "embediz-research-website", "sekurity-wiki"]);
      expect(catalog.featured.map(work => work.id)).toEqual(["homecam-doom", "embediz-research-website", "sekurity-wiki"]);
      expect(new Set(catalog.featured.map(work => work.href)).size).toBe(catalog.featured.length);
      for (const work of catalog.homeFeatured) expect(catalog.featured).toContain(work);
      for (const work of catalog.featured) {
        expect([...catalog.projects, ...catalog.tools]).toContain(work);
        expect(work.image).toMatch(/^\/images\/featured\/[^/]+\.(?:webp|svg)$/);
      }
    }
  });

  it("links both featured websites and keeps the device case study separate", () => {
    for (const locale of ["ko", "en"] as const) {
      const catalog = getCatalog(locale);
      for (const works of [catalog.homeFeatured, catalog.featured]) {
        expect(works.find(work => work.id === "embediz-research-website")?.siteHref).toBe("https://fev20.github.io/Embediz/");
        expect(works.find(work => work.id === "sekurity-wiki")?.siteHref).toBe("https://sekuwiki.pages.dev/");
        expect(works.find(work => work.id === "homecam-doom")?.siteHref).toBeUndefined();
      }
    }
  });

  it("keeps the two Embediz II topics and their separate schedules searchable", () => {
    for (const locale of ["ko", "en"] as const) {
      const catalog = getCatalog(locale);
      const study = catalog.projects.find(item => item.id === "embediz2")!;
      const [firmware, hardware] = study.topics!;
      expect(firmware.period).toBe(locale === "ko" ? "2027년 1월 1일~31일" : "January 1–31, 2027");
      expect(hardware.period).toBe(locale === "ko" ? "일정 미정" : "Dates to be announced");
      expect(study.result).toBeUndefined();
      const record = catalog.search.find(item => item.id === study.id)!;
      for (const topic of [firmware, hardware]) {
        expect(record.description).toContain(topic.summary);
        expect(record.description).toContain(topic.period);
      }
    }
  });

  it("publishes the same bilingual text through Vite and the Node build adapter", () => {
    const nodeCopy = readPublicProjectCopy(path.resolve(process.cwd(), "client/src/data/projects.json"));
    for (const locale of ["ko", "en"] as const) {
      const catalog = getCatalog(locale);
      expect(catalog.projects.length).toBe(metadata.length);
      for (const item of catalog.projects) {
        const record = catalog.search.find(entry => entry.kind === "project" && entry.id === item.id);
        expect(record?.title).toBe(nodeCopy[item.id].title[locale]);
        expect(record?.summary).toBe(nodeCopy[item.id].summary[locale]);
      }
      for (const item of catalog.featured) {
        expect([item.problem, item.process, item.result, item.image].every(Boolean)).toBe(true);
        if (item.kind === "tool") expect([item.technology, item.limitation, item.nextStep].every(Boolean)).toBe(true);
        expect(catalog.search.find(entry => entry.id === item.id)?.description).toContain(item.result);
      }
      expect(new Set(catalog.search.map(row => row.kind + "/" + row.id)).size).toBe(catalog.search.length);
    }
  });
});
