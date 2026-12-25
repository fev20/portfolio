import { ArrowRight, ArrowUpRight } from "lucide-react";
import { profile } from "@/data/portfolio";
import { homeSection, visitorUrl, type Locale } from "@/lib/visitorLocale";

export default function VisitorHero({ locale }: { locale: Locale }) {
  const en = locale === "en";
  return (
    <section className="visitor-hero" id="hero" aria-labelledby="hero-title">
      <div className="site-inner hero-spread">
        <div className="hero-copy">
          <p className="hero-subject">
            {en ? "Computer engineering · Security" : "컴퓨터공학 · 보안"}
          </p>
          <h1 id="hero-title">
            {en ? (
              <>
                Hi, I’m <span>miel.</span>
              </>
            ) : (
              <>
                안녕하세요,
                <br />
                <span>miel</span>입니다.
              </>
            )}
          </h1>
          <p>
            {en
              ? "I study hardware security and embedded systems while developing a variety of software. I enjoy exploring how technologies are built and how they work, analyzing hardware and software structures, and learning through hands-on experiments and implementation."
              : "하드웨어 보안과 임베디드 시스템을 공부하며, 다양한 소프트웨어를 개발하고 있습니다. 기술이 어떻게 만들어지고 동작하는지에 관심을 가지고, 하드웨어와 소프트웨어의 구조를 분석하며 직접 실험하고 구현하는 과정을 즐깁니다."}
          </p>
          <div className="hero-actions">
            <a
              className="visitor-button primary"
              href={homeSection(locale, "featured-heading")}
            >
              {en ? "Explore my work" : "대표 작업 보기"}
              <ArrowRight size={17} />
            </a>
            <div className="hero-external-links">
              {[
                { label: "GitHub", href: profile.github },
                { label: "Google Drive", href: profile.googleDrive },
              ].map(({ label, href }) => (
                <a
                  key={label}
                  className="visitor-text-link"
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {label}
                  <ArrowUpRight size={16} />
                </a>
              ))}
            </div>
          </div>
        </div>
        <figure className="hero-portrait">
          <img
            src={visitorUrl("/images/miel-360.webp")}
            srcSet={`${visitorUrl("/images/miel-360.webp")} 360w, ${visitorUrl("/images/miel-720.webp")} 720w`}
            sizes="(max-width:650px) 23vw, (max-width:1000px) 31vw, 355px"
            width="1086"
            height="1448"
            alt={en ? "miel’s profile illustration" : "miel의 프로필 일러스트"}
            fetchPriority="high"
          />
        </figure>
      </div>
    </section>
  );
}
