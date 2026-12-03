import { Search } from "lucide-react";
import {
  currentLocale,
  localPage,
  type VisitorProps,
} from "@/lib/visitorLocale";
export default function NotFound({ locale = currentLocale() }: VisitorProps) {
  const en = locale === "en";
  return (
    <main className="site-inner visitor-page">
      <header className="visitor-page-intro">
        <p>404</p>
        <h1>{en ? "Page not found" : "페이지를 찾을 수 없습니다"}</h1>
        <p>
          {en
            ? "Check the address or search the portfolio for a project or tool."
            : "주소를 확인하거나 포트폴리오에서 프로젝트와 도구를 검색해 보세요."}
        </p>
      </header>
      <div className="hero-actions">
        <a className="visitor-button primary" href={localPage(locale)}>
          {en ? "Go to homepage" : "홈으로"}
        </a>
        <a
          className="visitor-button ghost"
          href={localPage(locale, "/search/")}
        >
          <Search size={16} />
          {en ? "Search" : "검색"}
        </a>
      </div>
    </main>
  );
}
