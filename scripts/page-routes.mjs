import { tsImport } from "tsx/esm/api";
import { publicPages, locales } from "../client/src/data/pageMeta.mjs";
import { getCatalog } from "../client/src/data/catalog.mjs";

export function pageFile(href) {
  const parts = href
    .split("/")
    .filter(Boolean)
    .map(s => decodeURIComponent(s));
  if (parts.some(part => !/^[a-z0-9_-]+(?: [a-z0-9_-]+)*$/i.test(part)))
    throw Error("Unexpected page slug");
  return [...parts, "index.html"].join("/");
}

export async function releaseRoutes() {
  const { experiences, education, certifications, nowActivities } =
    await tsImport("../client/src/data/portfolio.ts", import.meta.url);
  const { demos } = await tsImport(
    "../client/src/data/demos.ts",
    import.meta.url
  );
  const canonical = locales.flatMap(publicPages);
  const aliases = new Map(
    getCatalog("ko").projects.map(p => [
      p.href.replace("/projects/", "/project/"),
      p.href,
    ])
  );
  const other = new Set([
    ...demos.map(d => "/demos/" + d.id + "/"),
    ...experiences.flatMap((e, i) =>
      [String(i), e.id].filter(Boolean).map(id => "/experience/" + id + "/")
    ),
    ...education.map((_, i) => "/education/edu/" + i + "/"),
    ...certifications.map((_, i) => "/education/cert/" + i + "/"),
    ...nowActivities.flatMap(c =>
      c.items.map(
        i => "/activity/" + c.id + "/" + encodeURIComponent(i.id) + "/"
      )
    ),
    "/login/",
    "/request-access/",
  ]);
  const extras = ["search-index.json", "sitemap.xml", "robots.txt"];
  const files = new Set(
    [...canonical.map(p => p.href), ...aliases.keys(), ...other]
      .map(pageFile)
      .concat(extras)
  );
  return { canonical, aliases, other, files };
}
