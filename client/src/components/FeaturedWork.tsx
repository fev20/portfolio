import { ArrowRight } from "lucide-react";
import { getCatalog, type FeaturedCase } from "@/data/catalog.mjs";
import { localPage, visitorUrl, type Locale } from "@/lib/visitorLocale";

function WorkCards({ works, locale, listing = false }: {
  works: FeaturedCase[];
  locale: Locale;
  listing?: boolean;
}) {
  const Heading = listing ? "h2" : "h3";
  return (
    <div className="featured-grid">
      {works.map(work => (
        <a
          key={work.id}
          href={visitorUrl(work.href)}
          className="featured-card"
          aria-labelledby={`featured-title-${work.id}`}
        >
          <div className={`featured-image preview-${work.id}`}>
            <img src={visitorUrl(work.image)} alt="" decoding="async" loading="lazy" />
          </div>
          <div className="featured-text">
            <Heading id={`featured-title-${work.id}`}>{work.title}</Heading>
            <p>{work.summary}</p>
            <span className="visitor-text-link">
              {locale === "en" ? "Read case study" : "작업 살펴보기"}
              <ArrowRight size={15} aria-hidden="true" />
            </span>
          </div>
        </a>
      ))}
    </div>
  );
}

export default function FeaturedWork({ locale }: { locale: Locale }) {
  const en = locale === "en";
  return (
    <section className="featured-works site-inner" aria-labelledby="featured-heading">
      <div className="section-head">
        <h2 id="featured-heading">{en ? "Featured work" : "대표 작업"}</h2>
        <a className="visitor-text-link" href={localPage(locale, "/featured/")}>
          {en ? "View all featured work" : "대표작업 전체 보기"}
          <ArrowRight size={16} aria-hidden="true" />
        </a>
      </div>
      <WorkCards works={getCatalog(locale).homeFeatured} locale={locale} />
    </section>
  );
}

export function FeaturedPage({ locale }: { locale: Locale }) {
  const en = locale === "en";
  return (
    <main className="visitor-page site-inner">
      <header className="visitor-page-intro">
        <h1>{en ? "Featured work" : "대표 작업"}</h1>
        <p>{en ? "Explore the camera DOOM port and the Embediz team website, with demonstrations and source material." : "홈캠 DOOM 포팅과 Embediz 연구팀 웹사이트의 결과와 근거를 살펴보세요."}</p>
      </header>
      <WorkCards works={getCatalog(locale).featured} locale={locale} listing />
    </main>
  );
}
