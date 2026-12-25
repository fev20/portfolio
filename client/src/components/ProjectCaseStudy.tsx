import SekurityCaseStudy from "./SekurityCaseStudy";
import type { CatalogProject } from "@/data/catalog.mjs";
import { visitorUrl, type Locale } from "@/lib/visitorLocale";

export function RelatedResearch({
  projectId,
  projects,
  locale,
}: {
  projectId: string;
  projects: CatalogProject[];
  locale: Locale;
}) {
  if (projectId !== "embediz-research-website") return null;
  const study = projects.find(p => p.id === "embediz2");
  if (!study?.topics?.length) return null;
  const en = locale === "en";
  return (
    <section className="research-topics related-research" id={study.id} aria-labelledby="research-heading">
      <h2 id="research-heading">
        {en ? "Embediz II research topics and dates" : "2차 연구 주제와 일정"}
      </h2>
      <p>{study.summary}</p>
      <dl>
        {study.topics.map(topic => (
          <div key={topic.title}>
            <dt>{topic.title}</dt>
            <dd className="research-period">{topic.period}</dd>
            <dd className="research-summary">{topic.summary}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export default function ProjectCaseStudy({ project, locale }: { project: CatalogProject; locale: Locale }) {
  const en = locale === "en";
  if (project.id === "sekurity-wiki") {
    return <SekurityCaseStudy locale={locale} siteHref={project.siteHref} />;
  }
  if (project.topics?.length) {
    return (
      <div className="detail-body research-topics">
        {project.topics.map(topic => (
          <section key={topic.title}>
            <h2 className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
              {topic.title}
              <span className="text-sm font-medium">{topic.period}</span>
            </h2>
            <p>{topic.summary}</p>
          </section>
        ))}
      </div>
    );
  }
  if (!project.result) return null;
  const sections = [
    [en ? "Project goal" : "프로젝트 목표", project.problem],
    [en ? "How it worked" : "진행 과정", project.process],
    [en ? "Published result" : "공개 결과", project.result],
    [en ? "Team and individual contributions" : "팀과 개인의 역할", project.contribution],
    [en ? "Scope and follow-up" : "범위와 후속 과제", project.limitation],
  ];
  return (
    <div className="detail-body">
      {project.demoHref && (
        <a className="visitor-button primary detail-launch" href={visitorUrl(project.demoHref)}>
          {en ? "Watch the device demo (Korean)" : "시연 영상보기"}
        </a>
      )}
      {sections.map(([heading, text]) => text && (
        <section key={heading}>
          <h2>{heading}</h2>
          <p>{text}</p>
        </section>
      ))}
    </div>
  );
}
