import { ArrowRight } from "lucide-react";
import { getCatalog } from "@/data/catalog.mjs";
import { localPage, visitorUrl, type Locale } from "@/lib/visitorLocale";

export default function FeaturedWork({ locale }: { locale: Locale }) {
  const en = locale === "en";
  return (
    <section
      className="featured-works site-inner"
      aria-labelledby="featured-heading"
    >
      <div className="section-head">
        <h2 id="featured-heading">{en ? "Featured work" : "대표 작업"}</h2>
        <a className="visitor-text-link" href={localPage(locale, "/tools/")}>
          {en ? "All tools" : "도구 전체 보기"}
          <ArrowRight size={16} />
        </a>
      </div>
      <div className="featured-grid">
        {getCatalog(locale).featured.map(work => (
          <a
            key={work.id}
            href={visitorUrl(work.href)}
            className="featured-card"
          >
            <div className={`featured-image preview-${work.id}`}>
              <img
                src={visitorUrl(`/images/featured/${work.id}.webp`)}
                alt=""
                decoding="async"
                loading="lazy"
              />
            </div>
            <div className="featured-text">
              <h3>{work.title}</h3>
              <p>{work.summary}</p>
              <span className="visitor-text-link">
                {en ? "Read case study" : "작업 살펴보기"}
                <ArrowRight size={15} />
              </span>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}
