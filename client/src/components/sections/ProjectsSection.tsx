import { ArrowRight, ChevronDown } from "lucide-react";
import AnimalBackground from "@/components/AnimalBackground";
import { getCatalog } from "@/data/catalog.mjs";
import { useProjects } from "@/data/projects";
import { PROJECT_CATEGORY_ORDER } from "@/lib/projectAppearance";
import { visitorUrl } from "@/lib/visitorLocale";

export default function ProjectsSection() {
  const originals = useProjects();
  const { projects } = getCatalog("ko");
  const publicById = new Map(projects.map(p => [p.id, p]));
  const categories = Array.from(
    new Set([...PROJECT_CATEGORY_ORDER, ...originals.map(p => p.category)])
  );
  return (
    <section id="projects" className="relative profile-projects">
      <AnimalBackground animal="mouse" placement="projects" />
      <div className="site-inner relative">
        <div className="section-head">
          <h2>프로젝트</h2>
          <a href={visitorUrl("/projects/")} className="visitor-text-link">
            전체 프로젝트
            <ArrowRight size={16} />
          </a>
        </div>
        <div className="profile-groups">
          {categories.map(category => {
            const entries = originals.filter(p => p.category === category);
            if (!entries.length) return null;
            return (
              <details
                key={category}
                open={import.meta.env.BASE_URL !== "/" || undefined}
                id={`project-cat-${category.replace(/\s+/g, "-")}`}
              >
                <summary>
                  <h3>{publicById.get(entries[0].id)?.category || category}</h3>
                  <span>{entries.length}개</span>
                  <ChevronDown size={18} aria-hidden="true" />
                </summary>
                <ul>
                  {entries.map(project => (
                    <li key={project.id}>
                      <a
                        data-project-id={project.id}
                        href={visitorUrl(
                          "/projects/" + encodeURIComponent(project.id) + "/"
                        )}
                      >
                        <strong>{project.title}</strong>
                        <span>
                          {project.description ||
                            publicById.get(project.id)?.summary}
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
              </details>
            );
          })}
        </div>
      </div>
    </section>
  );
}
