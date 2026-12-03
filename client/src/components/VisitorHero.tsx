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
              ? "I study hardware and web security. I build tools that let me follow an instruction, trace a function call or compare a paper’s results."
              : "하드웨어와 웹 보안을 공부합니다. 명령어의 실행을 따라가고, 함수의 연결을 찾고, 논문의 결과를 직접 검증하는 도구를 만듭니다."}
          </p>
          <div className="hero-actions">
            <a
              className="visitor-button primary"
              href={homeSection(locale, "featured-heading")}
            >
              {en ? "Explore my work" : "대표 작업 보기"}
              <ArrowRight size={17} />
            </a>
            <a
              className="visitor-text-link"
              href={profile.github}
              target="_blank"
              rel="noopener noreferrer"
            >
              GitHub
              <ArrowUpRight size={16} />
            </a>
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
