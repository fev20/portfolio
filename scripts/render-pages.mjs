import fs from "node:fs/promises";
import path from "node:path";
import { createServer } from "vite";
import { getCatalog } from "../client/src/data/catalog.mjs";
import { siteOrigin } from "../client/src/data/pageMeta.mjs";
import { pageFile, releaseRoutes } from "./page-routes.mjs";

const root = path.resolve(import.meta.dirname, "..");
const out = path.join(root, "dist/public");
const escape = value =>
  String(value).replace(
    /[&<>"']/g,
    c =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ]
  );
const attr = (name, value) => name + '="' + escape(value) + '"';
const routes = await releaseRoutes();
const source = (await fs.readFile(path.join(out, "index.html"), "utf8"))
  .replace(/<title>[\s\S]*?<\/title>/i, "")
  .replace(/<meta\s+name="description"[\s\S]*?>/i, "");
function head(info, paired = true) {
  const url = siteOrigin + info.href;
  const tags = [
    "<title>" + escape(info.title) + "</title>",
    '<meta name="description" ' + attr("content", info.summary) + ">",
    '<link rel="canonical" ' + attr("href", url) + ">",
  ];
  if (paired) {
    for (const lang of ["ko", "en", "x-default"]) {
      const href =
        (lang === "x-default" ? "ko" : lang) === info.locale
          ? info.href
          : info.alternate;
      tags.push(
        '<link rel="alternate" ' +
          attr("hreflang", lang) +
          " " +
          attr("href", siteOrigin + href) +
          ">"
      );
    }
  }
  for (const [key, value] of Object.entries({
    type: "website",
    title: info.title,
    description: info.summary,
    url,
    image: siteOrigin + info.image,
    locale: info.locale === "en" ? "en_US" : "ko_KR",
  })) {
    tags.push(
      "<meta " +
        attr("property", "og:" + key) +
        " " +
        attr("content", value) +
        ">"
    );
  }
  const data = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: info.title,
    description: info.summary,
    url,
    inLanguage: info.locale,
  };
  tags.push(
    '<script type="application/ld+json">' +
      JSON.stringify(data).replace(/</g, "\\u003c") +
      "</script>"
  );
  return tags.join("\n");
}
async function write(name, html) {
  const dest = path.join(out, name);
  await fs.mkdir(path.dirname(dest), { recursive: true });
  await fs.writeFile(dest, html);
}
const ssg = await createServer({
  configFile: path.join(root, "vite.config.pages.ts"),
  mode: "production",
  server: { middlewareMode: true, hmr: false, watch: null },
  appType: "custom",
  logLevel: "error",
});
try {
  const { renderPage } = await ssg.ssrLoadModule("/src/entry-static.tsx");
  function html(info, body, extra = "") {
    return source
      .replace('<html lang="ko">', "<html " + attr("lang", info.locale) + ">")
      .replace(
        "</head>",
        () => head(info, Boolean(info.alternate)) + extra + "\n</head>"
      )
      .replace(
        '<div id="root"></div>',
        () => '<div id="root">' + body + "</div>"
      );
  }
  const canonical = new Map();
  for (const info of routes.canonical) {
    const document = html(info, renderPage(info.href));
    canonical.set(info.href, document);
    await write(pageFile(info.href), document);
  }
  for (const [alias, url] of routes.aliases) {
    await write(pageFile(alias), canonical.get(url));
  }
  for (const url of routes.other) {
    // Legacy-only routes initialize from the app. Keep them out of the discovery catalog.
    const info = {
      href: url,
      title: "포트폴리오 기록 | miel",
      summary: "miel 포트폴리오의 활동 기록과 안내",
      image: "/images/miel-720.webp",
      locale: "ko",
    };
    await write(
      pageFile(url),
      html(
        info,
        '<a href="/">miel 포트폴리오</a>',
        '<meta name="robots" content="noindex,follow">'
      )
    );
  }
  const tools = getCatalog("ko").tools;
  for (const tool of tools) {
    const filename = pageFile(tool.actionHref);
    const document = await fs.readFile(path.join(out, filename), "utf8");
    const info = {
      href: tool.actionHref,
      title: tool.title + " | miel",
      summary: tool.summary,
      image: "/images/miel-720.webp",
      locale: "ko",
    };
    let standalone = document
      .replace(/<title>[\s\S]*?<\/title>/i, "")
      .replace(/<meta\s+name="description"[^>]*>/i, "");
    if (!/<h1(?:\s|>)/i.test(standalone)) {
      const fallback =
        "<noscript><main><h1>" +
        escape(tool.title) +
        "</h1><p>" +
        escape(tool.summary) +
        '</p><a href="' +
        escape(tool.href) +
        '">도구 소개와 사용 방법</a></main></noscript>';
      standalone = standalone.replace("</body>", () => fallback + "</body>");
    }
    await write(
      filename,
      standalone.replace("</head>", () => head(info, false) + "\n</head>")
    );
  }
  await write(
    "search-index.json",
    JSON.stringify({ ko: getCatalog("ko").search, en: getCatalog("en").search })
  );
  const urls = [...canonical.keys(), ...tools.map(t => t.actionHref)];
  await write(
    "sitemap.xml",
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
      urls
        .map(u => "<url><loc>" + escape(siteOrigin + u) + "</loc></url>")
        .join("\n") +
      "\n</urlset>\n"
  );
  await write(
    "robots.txt",
    "User-agent: *\nAllow: /\nSitemap: " + siteOrigin + "/sitemap.xml\n"
  );
  console.log(
    "Generated " +
      canonical.size +
      " bilingual pages, " +
      (routes.aliases.size + routes.other.size) +
      " compatibility pages and " +
      urls.length +
      " sitemap entries."
  );
} finally {
  await ssg.close();
}
