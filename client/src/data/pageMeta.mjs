import { getCatalog } from "./catalog.mjs";

export const siteOrigin = "https://miel02.site";
export const locales = ["ko", "en"];
const dictionaries = {
  ko: [
    [
      "",
      "miel | 보안 포트폴리오",
      "컴퓨터공학과 보안을 공부하는 miel의 프로젝트, 실습 도구와 연구 기록입니다.",
    ],
    ["featured/", "대표 작업 | miel", "홈캠 DOOM 포팅과 Embediz 연구팀 웹사이트의 결과·출처를 살펴보세요."],
    [
      "projects/",
      "프로젝트 | miel",
      "보안 연구와 동아리 활동, 개발 프로젝트의 역할과 공개 결과를 확인하세요.",
    ],
    [
      "tools/",
      "AI in Practice | miel",
      "AI를 활용해 만든 프로젝트의 목적과 구현 과정, 결과를 살펴보고 브라우저에서 직접 실행해 보세요.",
    ],
    [
      "search/",
      "포트폴리오 검색 | miel",
      "한국어와 영어로 공개 프로젝트, AI 활용 작업, 다운로드 자료를 검색하세요.",
    ],
  ],
  en: [
    [
      "",
      "miel | Security portfolio",
      "Projects, browser tools and research notes from miel, a computer engineering student studying security.",
    ],
    ["featured/", "Featured work | miel", "Explore the camera DOOM port and the Embediz team website, with demonstrations and source material."],
    [
      "projects/",
      "Projects | miel",
      "Browse security research, student activities and development projects with public records.",
    ],
    [
      "tools/",
      "AI in Practice | miel",
      "Explore projects built with AI, their goals, development process and results, and try them in your browser.",
    ],
    [
      "search/",
      "Search the portfolio | miel",
      "Search public projects, AI-assisted work and downloads in English or Korean.",
    ],
  ],
};
export function publicPages(locale) {
  const base = locale === "en" ? "/en/" : "/";
  const catalog = getCatalog(locale);
  return [
    ...dictionaries[locale].map(([slug, title, summary]) => ({
      href: base + slug,
      title,
      summary,
    })),
    ...[...catalog.projects, ...catalog.tools].map(item => ({
      href: item.href,
      title: item.title + " | miel",
      summary: item.summary,
      image: item.image,
    })),
  ].map(page => ({
    ...page,
    locale,
    image: page.image || "/images/miel-720.webp",
    alternate: locale === "en" ? page.href.slice(3) : "/en" + page.href,
  }));
}
export function pageMeta(pathname) {
  let path = pathname.replace(/^\/project\//, "/projects/");
  if (!path.endsWith("/")) path += "/";
  const locale = /^\/en\//.test(path) ? "en" : "ko";
  return publicPages(locale).find(page => page.href === path);
}
