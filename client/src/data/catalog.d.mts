export type Locale = "ko" | "en";
export type CatalogLink = { label: string; href: string };
export type CatalogBase = { id: string; title: string; summary: string; href: string; tags: string[] };
export type CatalogDownload = CatalogBase & { owner: string };
type Publication = CatalogBase & {
  category: string;
  links: CatalogLink[];
  downloads: CatalogDownload[];
  period?: string;
  role?: string;
  status?: string;
};
export type CatalogProject = Publication & { kind: "project" };
export type CatalogTool = Publication & {
  kind: "tool";
  actionHref: string;
  role: string;
  evidence: string;
  contribution: string;
  aiUse: string;
  problem?: string;
  technology?: string;
  process?: string;
  result?: string;
  limitation?: string;
  nextStep?: string;
};
export type FeaturedCase = CatalogTool & Required<Pick<CatalogTool, "problem" | "technology" | "process" | "result" | "limitation" | "nextStep">>;
export type SearchItem = CatalogBase & { kind: "project" | "tool" | "download"; description: string };
export function getCatalog(locale?: Locale): {
  projects: CatalogProject[];
  tools: CatalogTool[];
  featured: FeaturedCase[];
  downloads: CatalogDownload[];
  search: SearchItem[];
};
