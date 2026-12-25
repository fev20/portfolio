import { ArrowRight } from "lucide-react";
import { getCatalog, type FeaturedCase } from "@/data/catalog.mjs";
import { localPage, visitorUrl, type Locale } from "@/lib/visitorLocale";

function WorkCards({
  works,
  locale,
  listing = false,
}: {
  works: FeaturedCase[];
  locale: Locale;
  listing?: boolean;
}) {
  const Heading = listing ? "h2" : "h3";
  return (
    <div className="featured-grid">
      {works.map(work => (
        <article
          key={work.id}
          className="featured-card"
          aria-labelledby={`featured-title-${work.id}`}
        >
          <div className={`featured-image preview-${work.id}`}>
            <img
              src={visitorUrl(work.image)}
              alt=""
              decoding="async"
              loading="lazy"
            />
          </div>
          <div className="featured-text">
            <Heading id={`featured-title-${work.id}`}>
              <a href={visitorUrl(work.href)}>{work.title}</a>
            </Heading>
            {work.id === "sekurity-wiki" && (
              <small>Web Platform · AI-Assisted Development</small>
            )}
            <p>{work.summary}</p>
            <ul className="visitor-tags featured-tags">
              {work.tags.map(tag => (
                <li key={tag}>{tag}</li>
              ))}
            </ul>
            <div className="featured-actions">
              <a href={visitorUrl(work.href)} className="visitor-text-link">
                {locale === "en" ? "Read case study" : "프로젝트 자세히 보기"}
                <ArrowRight size={15} aria-hidden="true" />
              </a>
              {work.siteHref && (
                <a
                  className="visitor-text-link"
                  href={work.siteHref}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {locale === "en"
                    ? "Visit live service"
                    : "실제 서비스 방문하기"}{" "}
                  ↗
                </a>
              )}
              {work.id === "embediz-research-website" && (
                <a
                  className="visitor-text-link"
                  href={localPage(locale, "/projects/embediz2/")}
                >
                  {locale === "en" ? "Embediz II topics and dates" : "2차 연구 주제와 일정"}
                  <ArrowRight size={15} aria-hidden="true" />
                </a>
              )}
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

export default function FeaturedWork({ locale }: { locale: Locale }) {
  const en = locale === "en";
  return (
    <section
      className="featured-works site-inner"
      aria-labelledby="featured-heading"
    >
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
        <p>{en ? "Explore the camera DOOM port the Embediz team website and seKUrity Wiki, with demonstrations and source material." : "홈캠 DOOM 포팅, Embediz 연구팀 웹사이트와 seKUrity Wiki의 결과와 근거를 살펴보세요."}</p>
      </header>
      <WorkCards works={getCatalog(locale).featured} locale={locale} listing />
    </main>
  );
}
