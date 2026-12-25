import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useParams } from "wouter";
import {
  ArrowDownToLine,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Cpu,
  FileText,
  FlaskConical,
  Folder,
  Layers,
  Search,
  SlidersHorizontal,
  Workflow,
  X,
} from "lucide-react";
import { getCatalog, type SearchItem } from "@/data/catalog.mjs";
import {
  currentLocale,
  localPage,
  visitorUrl,
  type Locale,
  type VisitorProps,
} from "@/lib/visitorLocale";
import { projectAssetUrl } from "@/lib/projectMedia";
import NotFound from "./NotFound";
import ProjectCaseStudy, { RelatedResearch } from "@/components/ProjectCaseStudy";

type Entry = {
  id: string;
  title: string;
  summary: string;
  href: string;
  tags: string[];
};
type DetailProps = VisitorProps & { id?: string };

export function PageIntro({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <header className="visitor-page-intro">
      <h1>{title}</h1>
      {children && <p>{children}</p>}
    </header>
  );
}
function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a className="visitor-back" href={href}>
      <ArrowLeft size={16} />
      {children}
    </a>
  );
}
export function Tags({ tags }: { tags: string[] }) {
  return tags.length ? (
    <ul className="visitor-tags">
      {tags.map(tag => (
        <li key={tag}>{tag}</li>
      ))}
    </ul>
  ) : null;
}
export function ToolMark({ id }: { id: string }) {
  const Item = id.includes("risc")
    ? Cpu
    : id.includes("atlas")
      ? Workflow
      : id.includes("rrip")
        ? Layers
        : id.includes("moa")
          ? Search
          : id.includes("desk")
            ? FlaskConical
            : BookOpen;
  return (
    <span className="tool-mark" aria-hidden="true">
      <Item strokeWidth={1.6} size={23} />
    </span>
  );
}
function tidyQuery(q: string) {
  return q.trim().normalize("NFKC").toLocaleLowerCase();
}
function matchQuery(item: Entry, query: string) {
  const content = tidyQuery([item.title, item.summary, ...item.tags].join(" "));
  const compact = content.replace(/\s+/g, "");
  return query
    .split(/\s+/)
    .every(word => content.includes(word) || compact.includes(word));
}
function FilterQuery({
  value,
  setValue,
  label,
  clear,
}: {
  value: string;
  setValue: (s: string) => void;
  label: string;
  clear: string;
}) {
  return (
    <div className="visitor-search-input">
      <Search size={19} aria-hidden="true" />
      <input
        type="search"
        value={value}
        aria-label={label}
        placeholder={label}
        maxLength={240}
        onChange={e => setValue(e.currentTarget.value)}
      />
      {value && (
        <button
          type="button"
          className="site-icon"
          aria-label={clear}
          onClick={() => setValue("")}
        >
          <X size={16} />
        </button>
      )}
    </div>
  );
}
function EmptyResults({ en, clear }: { en: boolean; clear: () => void }) {
  return (
    <div className="visitor-empty">
      <h2>{en ? "No matching results" : "일치하는 결과가 없습니다"}</h2>
      <button type="button" onClick={clear} className="visitor-button ghost">
        {en ? "Clear filters" : "필터 초기화"}
      </button>
    </div>
  );
}
function cardLink(entry: Entry) {
  return (
    <a className="catalog-project" href={visitorUrl(entry.href)} key={entry.id}>
      <div className="catalog-card-top">
        <Folder size={21} aria-hidden="true" />
        <ArrowUpRight size={17} aria-hidden="true" />
      </div>
      <h2>{entry.title}</h2>
      <p>{entry.summary}</p>
      <Tags tags={entry.tags.slice(0, 4)} />
    </a>
  );
}
export function ProjectsPage({ locale = currentLocale() }: VisitorProps) {
  const en = locale === "en";
  const catalog = useMemo(() => getCatalog(locale), [locale]);
  const [category, setCategory] = useState("");
  const [query, setQuery] = useState("");
  const categories = Array.from(
    new Set(catalog.projects.map(item => item.category).filter(Boolean))
  );
  const entries = catalog.projects.filter(
    item =>
      (!category || item.category === category) &&
      matchQuery(item, tidyQuery(query))
  );
  function clear() {
    setCategory("");
    setQuery("");
  }
  return (
    <main className="site-inner visitor-page">
      <PageIntro title={en ? "Projects" : "프로젝트"}>
        {en
          ? "Security research, coursework and collaborative projects."
          : "보안 연구, 수업, 팀 활동에서 진행한 프로젝트입니다."}
      </PageIntro>
      <div className="visitor-filter-row">
        <FilterQuery
          value={query}
          setValue={setQuery}
          label={en ? "Search projects" : "프로젝트 검색"}
          clear={en ? "Clear search" : "검색 지우기"}
        />
        <label className="visitor-select">
          <SlidersHorizontal size={16} />
          <span className="sr-only">{en ? "Category" : "분류"}</span>
          <select value={category} onChange={e => setCategory(e.target.value)}>
            <option value="">{en ? "All categories" : "전체 분류"}</option>
            {categories.map(c => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>
      </div>
      <p className="visitor-count" aria-live="polite">
        {en ? `${entries.length} projects` : `프로젝트 ${entries.length}개`}
      </p>
      {entries.length ? (
        <div className="visitor-project-grid">{entries.map(cardLink)}</div>
      ) : (
        <EmptyResults en={en} clear={clear} />
      )}
    </main>
  );
}
export function ToolsPage({ locale = currentLocale() }: VisitorProps) {
  const en = locale === "en",
    { tools } = getCatalog(locale);
  return (
    <main className="site-inner visitor-page">
      <PageIntro title="AI in Practice">
        {en
          ? "Explore projects built with AI, how they were developed and what you can try in your browser."
          : "AI를 활용해 만든 프로젝트의 목적과 구현 과정을 읽고, 브라우저에서 직접 실행할 수 있습니다."}
      </PageIntro>
      <div className="visitor-tools">
        {tools.map(tool => (
          <article className="visitor-tool-row" key={tool.id}>
            <ToolMark id={tool.id} />
            <div>
              <h2>
                <a href={visitorUrl(tool.href)}>{tool.title}</a>
              </h2>
              <p>{tool.summary}</p>
              <Tags tags={tool.tags} />
            </div>
            <a className="visitor-button ghost" href={visitorUrl(tool.href)}>
              {en ? "View project" : "자세히 보기"}
              <ArrowRight size={15} />
            </a>
          </article>
        ))}
      </div>
    </main>
  );
}
export function SearchPage({ locale = currentLocale() }: VisitorProps) {
  const en = locale === "en";
  const [index, setIndex] = useState<Record<Locale, SearchItem[]> | null>(() =>
    typeof window === "undefined"
      ? { ko: getCatalog("ko").search, en: getCatalog("en").search }
      : null
  );
  const [error, setError] = useState(false),
    [attempt, retry] = useState(0);
  useEffect(() => {
    const abort = new AbortController();
    setError(false);
    fetch(visitorUrl("/search-index.json"), { signal: abort.signal })
      .then(async response => {
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (!Array.isArray(data.ko) || !Array.isArray(data.en))
          throw new Error();
        if (!abort.signal.aborted) setIndex(data);
      })
      .catch(() => {
        if (!abort.signal.aborted) setError(true);
      });
    return () => abort.abort();
  }, [attempt]);
  const [query, changeQuery] = useState(() =>
    typeof window === "undefined"
      ? ""
      : (new URLSearchParams(window.location.search).get("q")?.slice(0, 240) ??
        "")
  );
  const [kind, changeKind] = useState(() => {
    const value =
      typeof window === "undefined"
        ? ""
        : (new URLSearchParams(window.location.search).get("kind") ?? "");
    return ["project", "tool", "download"].includes(value) ? value : "";
  });
  const kinds: Record<string, string> = {
    project: en ? "Projects" : "프로젝트",
    tool: "AI",
    download: en ? "Downloads" : "다운로드",
  };
  function updateParameter(key: string, value: string) {
    const url = new URL(window.location.href);
    if (value) url.searchParams.set(key, value);
    else url.searchParams.delete(key);
    window.history.replaceState(window.history.state, "", url);
  }
  function setQuery(value: string) {
    changeQuery(value);
    updateParameter("q", value);
  }
  function setKind(value: string) {
    changeKind(value);
    updateParameter("kind", value);
  }
  const otherById = useMemo(
    () =>
      new Map(
        index?.[en ? "ko" : "en"].map(item => [item.kind + item.id, item])
      ),
    [index, en]
  );
  const q = tidyQuery(query);
  const entries = (index?.[locale] ?? []).filter(item => {
    if (kind && kind !== item.kind) return false;
    const alt = otherById.get(item.kind + item.id);
    return matchQuery(
      {
        ...item,
        tags: [
          ...item.tags,
          item.description ?? "",
          alt?.title ?? "",
          alt?.summary ?? "",
          alt?.description ?? "",
          ...(alt?.tags ?? []),
        ],
      },
      q
    );
  });
  return (
    <main className="site-inner visitor-page">
      <PageIntro title={en ? "Search" : "통합 검색"}>
        {en
          ? "Find public projects, AI-assisted work and downloadable material."
          : "공개 프로젝트, AI 활용 작업, 다운로드 자료를 찾아보세요."}
      </PageIntro>
      <FilterQuery
        value={query}
        setValue={setQuery}
        label={
          en
            ? "Search by title, topic or technology"
            : "제목, 주제, 기술로 검색"
        }
        clear={en ? "Clear search" : "검색 지우기"}
      />
      <div
        className="visitor-filter-tabs"
        role="group"
        aria-label={en ? "Result type" : "자료 종류"}
      >
        {[["", en ? "All" : "전체"], ...Object.entries(kinds)].map(
          ([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setKind(key)}
              aria-pressed={key === kind}
            >
              {label}
            </button>
          )
        )}
      </div>
      <p className="visitor-count" aria-live="polite">
        {index
          ? en
            ? `${entries.length} results`
            : `검색 결과 ${entries.length}개`
          : error
            ? en
              ? "Search could not be loaded."
              : "검색 목록을 불러오지 못했습니다."
            : en
              ? "Loading the search index…"
              : "검색 목록을 불러오는 중…"}
      </p>
      {error && (
        <button
          type="button"
          className="visitor-button ghost"
          onClick={() => retry(a => a + 1)}
        >
          {en ? "Try again" : "다시 시도"}
        </button>
      )}
      {index &&
        (entries.length ? (
          <ul className="visitor-results">
            {entries.map(item => (
              <li key={item.kind + item.id}>
                <a
                  href={
                    projectAssetUrl(item.href)
                      ? visitorUrl(item.href)
                      : undefined
                  }
                >
                  <span className="search-icon" aria-hidden="true">
                    {item.kind === "download" ? (
                      <ArrowDownToLine size={20} />
                    ) : item.kind === "tool" ? (
                      <Cpu size={20} />
                    ) : (
                      <FileText size={20} />
                    )}
                  </span>
                  <span>
                    <small>{kinds[item.kind]}</small>
                    <strong>{item.title}</strong>
                    {item.summary && (
                      <span className="result-summary">{item.summary}</span>
                    )}
                  </span>
                  <ArrowUpRight size={17} />
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyResults
            en={en}
            clear={() => {
              setQuery("");
              setKind("");
            }}
          />
        ))}
    </main>
  );
}
function Sources({
  links,
  locale,
}: {
  links: { href: string; label: string }[];
  locale: Locale;
}) {
  const safe = links
    .map(link => ({ ...link, href: projectAssetUrl(link.href) }))
    .filter(link => link.href);
  return safe.length ? (
    <section className="visitor-sources">
      <h2>{locale === "en" ? "Sources & evidence" : "출처와 자료"}</h2>
      <ul>
        {safe.map((item, i) => (
          <li key={item.href + i}>
            <a href={item.href} target="_blank" rel="noopener noreferrer">
              {item.label}
              <ArrowUpRight size={16} />
            </a>
          </li>
        ))}
      </ul>
    </section>
  ) : null;
}
export function ToolDetailPage({ id, locale = currentLocale() }: DetailProps) {
  const params = useParams<{ id: string }>(),
    en = locale === "en",
    catalog = getCatalog(locale);
  const tool = catalog.tools.find(t => t.id === (id ?? params.id));
  if (!tool) return <NotFound />;
  const sections = [
    [en ? "The problem" : "문제와 목표", tool.problem],
    [en ? "My role" : "역할", tool.role],
    [en ? "Technology choices" : "기술과 선택 이유", tool.technology],
    [en ? "Implementation & decisions" : "구현 과정과 선택", tool.process],
    [en ? "Result" : "결과", tool.result],
    [en ? "Evidence" : "검증 근거", tool.evidence],
    [en ? "My contribution" : "내가 한 일", tool.contribution],
    [en ? "AI collaboration" : "AI 협업", tool.aiUse],
    [en ? "Limitations" : "한계", tool.limitation],
    [en ? "Next steps" : "남은 과제", tool.nextStep],
  ];
  return (
    <main className="site-inner visitor-page visitor-detail">
      <BackLink href={localPage(locale, "/tools/")}>
        {en ? "Back to AI in Practice" : "AI in Practice로 돌아가기"}
      </BackLink>
      <PageIntro title={tool.title}>{tool.summary}</PageIntro>
      <Tags tags={tool.tags} />
      <a
        className="visitor-button primary detail-launch"
        href={visitorUrl(tool.actionHref)}
      >
        {en ? "Open tool (Korean interface)" : "도구 열기"}
        <ArrowUpRight size={17} />
      </a>
      <div className="detail-body">
        {sections
          .filter(([, text]) => text)
          .map(([heading, text]) => (
            <section key={heading}>
              <h2>{heading}</h2>
              <p>{text}</p>
            </section>
          ))}
      </div>
      <Sources links={tool.links} locale={locale} />
      {tool.downloads.length > 0 && (
        <section className="visitor-sources">
          <h2>{en ? "Downloads" : "다운로드"}</h2>
          <ul>
            {tool.downloads.map(d => (
              <li key={d.id}>
                <a href={visitorUrl(d.href)} download>
                  {d.title}
                  <ArrowDownToLine size={16} />
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
export function EnglishProjectPage({ id, locale = "en" }: DetailProps) {
  const params = useParams<{ id: string }>(),
    { projects } = getCatalog(locale),
    project = projects.find(item => item.id === (id ?? params.id));
  if (!project) return <NotFound />;
  return (
    <main className="site-inner visitor-page visitor-detail">
      <BackLink href={localPage(locale, "/projects/")}>All projects</BackLink>
      <PageIntro title={project.title}>{project.summary}</PageIntro>
      <Tags tags={project.tags} />
      <dl className="visitor-facts">
        {[
          ["Category", project.category],
          ["Role", project.role],
          ["Period", project.period],
          ["Status", project.status],
        ]
          .filter(([, v]) => v)
          .map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
      </dl>
      <RelatedResearch projectId={project.id} projects={projects} locale={locale} />
      <ProjectCaseStudy project={project} locale={locale} />
      <Sources links={project.links} locale={locale} />
      {project.downloads.length > 0 && (
        <section className="visitor-sources">
          <h2>Downloads</h2>
          <ul>
            {project.downloads.map(d => (
              <li key={d.id}>
                <a href={visitorUrl(d.href)}>
                  {d.title}
                  <ArrowDownToLine size={16} />
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
      <a
        href={localPage(
          "ko",
          "/projects/" + encodeURIComponent(project.id) + "/"
        )}
        className="visitor-button ghost"
        lang="en"
      >
        Full project record in Korean
        <ArrowRight size={16} />
      </a>
    </main>
  );
}
