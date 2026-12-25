import { useState } from "react";
import { useParams } from "wouter";
import { ArrowLeft, ArrowUpRight, FileText, Folder } from "lucide-react";
import { getCatalog } from "@/data/catalog.mjs";
import { useProjects, type Project, type ProjectFolder } from "@/data/projects";
import {
  getProjectAccent,
  getProjectAppearance,
} from "@/lib/projectAppearance";
import { localPdfPreviewUrl, projectAssetUrl } from "@/lib/projectMedia";
import ProtectedDownload from "@/components/ProtectedDownload";
import RestrictedProjectFiles from "@/components/RestrictedProjectFiles";
import { authEnabled } from "@/utils/auth";
import ProjectMedia from "@/components/ProjectMedia";
import ProjectCaseStudy, { RelatedResearch } from "@/components/ProjectCaseStudy";
import { visitorUrl } from "@/lib/visitorLocale";
import NotFound from "./NotFound";
import { PageIntro, Tags } from "./PortfolioPages";

export default function ProjectDetail({
  id,
}: {
  id?: string;
  params?: unknown;
}) {
  const params = useParams<{ id: string }>();
  const project = useProjects().find(p => p.id === (id ?? params.id));
  return project ? (
    <ProjectRecord key={project.id} project={project} />
  ) : (
    <NotFound />
  );
}

function ProjectRecord({ project }: { project: Project }) {
  const [folders, setFolders] = useState<ProjectFolder[]>([]);
  const { projects } = getCatalog("ko");
  const published = projects.find(record => record.id === project.id);
  const previewMode = import.meta.env.BASE_URL !== "/";
  const summary = previewMode
    ? project.description
    : published?.summary || project.description;
  const active = folders.at(-1);
  const files = active ? active.files : project.files;
  const previewFile = project.files?.find(
    file =>
      file.type !== "folder" && !file.protection && localPdfPreviewUrl(file.url)
  );
  const preview =
    previewFile && previewFile.type !== "folder"
      ? localPdfPreviewUrl(previewFile.url)
      : "";
  const links = [
    ...(published?.links ?? []),
    ...[
      { label: "사이트 보기", href: project.links.site },
      { label: "GitHub 보기", href: project.links.github },
      { label: "보고서 보기", href: project.links.report },
    ],
  ]
    .map(item => ({ ...item, href: projectAssetUrl(item.href) }))
    .filter(
      (item, index, array) =>
        item.href && array.findIndex(link => link.href === item.href) === index
    );
  const facts = [
    ["소속", project.organization],
    ["역할", project.role || (!previewMode ? published?.role : undefined)],
    ["기간", project.period],
    ["상태", project.status],
  ].filter(([, v]) => v?.trim());
  return (
    <main className="site-inner visitor-page visitor-detail">
      <a href={visitorUrl("/projects/")} className="visitor-back">
        <ArrowLeft size={16} />
        프로젝트 목록으로
      </a>
      <PageIntro
        title={previewMode ? project.title : published?.title || project.title}
      >
        {summary}
      </PageIntro>
      <Tags tags={project.tags} />
      {facts.length > 0 && (
        <dl className="visitor-facts">
          {facts.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
      )}
      <RelatedResearch projectId={project.id} projects={projects} locale="ko" />
      {!previewMode && published && !project.sections?.length && <ProjectCaseStudy project={published} locale="ko" />}
      <div className="detail-body">
        {project.description && project.description !== summary && (
          <section>
            <h2>프로젝트 소개</h2>
            <p className="whitespace-pre-wrap">{project.description}</p>
          </section>
        )}
        {project.sections
          ?.filter(
            section => section.paragraphs?.length || section.items?.length
          )
          .map((section, i) => (
            <section key={i}>
              <h2>{section.title}</h2>
              {section.paragraphs?.map((p, j) => (
                <p className="whitespace-pre-wrap" key={j}>
                  {p}
                </p>
              ))}
              {Boolean(section.items?.length) && (
                <ul className="list-disc pl-5">
                  {section.items?.map((item, j) => (
                    <li key={j}>{item}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}
      </div>
      <ProjectMedia
        project={project}
        accent={getProjectAccent(project)}
        borderColor={getProjectAppearance(project).bright}
      />
      {links.length > 0 && (
        <section className="visitor-sources">
          <h2>관련 링크</h2>
          <ul>
            {links.map(link => (
              <li key={link.href}>
                <a href={link.href} target="_blank" rel="noopener noreferrer">
                  {link.label}
                  <ArrowUpRight size={16} />
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}
      {preview && previewFile && (
        <section className="visitor-sources">
          <h2>문서 미리보기</h2>
          <iframe
            className="project-pdf"
            src={preview}
            loading="lazy"
            title={previewFile.name}
          />
        </section>
      )}
      {project.hasRestrictedFiles || files?.length || active ? (
        <section className="visitor-sources">
          <h2>{active ? active.name : "자료"}</h2>
          {active && (
            <button
              type="button"
              className="visitor-back"
              onClick={() => setFolders(folders.slice(0, -1))}
            >
              <ArrowLeft size={16} />
              상위 폴더
            </button>
          )}
          <ul className="project-files">
            {files?.map((file, i) =>
              file.type === "folder" ? (
                <li key={i}>
                  <button
                    type="button"
                    className="visitor-button ghost"
                    onClick={() => setFolders([...folders, file])}
                  >
                    <Folder size={16} />
                    {file.name}
                  </button>
                </li>
              ) : file.protection ? (
                <li key={i}>
                  <ProtectedDownload
                    url={file.url}
                    filename={file.name}
                    label={file.name}
                    protection={file.protection}
                  />
                </li>
              ) : projectAssetUrl(file.url) ? (
                <li key={i}>
                  <a
                    href={projectAssetUrl(file.url)}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <FileText size={16} />
                    {file.name}
                    <ArrowUpRight size={15} />
                  </a>
                </li>
              ) : null
            )}
          </ul>
          {active && !files?.length && <p>폴더에 공개 자료가 없습니다.</p>}
          {project.hasRestrictedFiles && authEnabled && !active && (
            <RestrictedProjectFiles projectId={project.id} />
          )}
          {project.hasRestrictedFiles && (
            <a
              href={visitorUrl("/request-access")}
              className="visitor-text-link"
            >
              비공개 자료 열람 문의
              <ArrowUpRight size={15} aria-hidden="true" />
            </a>
          )}
        </section>
      ) : null}
    </main>
  );
}
