import { useEffect, useRef, useState } from "react";
import { Menu, Moon, Search, Sun, X } from "lucide-react";
import { useLocation, useSearch } from "wouter";
import { useTheme } from "@/contexts/ThemeContext";
import {
  alternatePage,
  currentLocale,
  homeSection,
  localPage,
  type VisitorProps,
} from "@/lib/visitorLocale";
import "@/visitor.css";

export default function SiteHeader({ locale = currentLocale() }: VisitorProps) {
  const en = locale === "en";
  const [pathname] = useLocation();
  const search = useSearch();
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const { theme, toggleTheme } = useTheme();
  const nav = [
    {
      href: localPage(locale, "/projects/"),
      title: en ? "Projects" : "프로젝트",
    },
    { href: localPage(locale, "/tools/"), title: en ? "Tools" : "도구" },
    { href: homeSection(locale, "about"), title: en ? "About" : "소개" },
  ];
  useEffect(() => {
    if (!open) return;
    function closeOnEscape(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    }
    function onHashChange() {
      setOpen(false);
    }
    document.addEventListener("keydown", closeOnEscape);
    window.addEventListener("hashchange", onHashChange);
    return () => {
      document.removeEventListener("keydown", closeOnEscape);
      window.removeEventListener("hashchange", onHashChange);
    };
  }, [open]);

  const navLinks = nav.map(({ href, title }) => (
    <a
      key={href}
      href={href}
      onClick={() => setOpen(false)}
      aria-current={
        !href.includes("#") && (pathname + "/").startsWith(href)
          ? "page"
          : undefined
      }
    >
      {title}
    </a>
  ));
  const other = en ? "ko" : "en";
  const themeLabel = en
    ? theme === "dark"
      ? "Light theme"
      : "Dark theme"
    : theme === "dark"
      ? "밝은 테마"
      : "어두운 테마";
  return (
    <>
      <a className="visitor-skip" href="#portfolio-content">
        {en ? "Skip to content" : "본문으로 건너뛰기"}
      </a>
      <header className="site-bar">
        <div className="site-inner site-bar-row">
          <a
            className="site-brand"
            href={localPage(locale)}
            aria-label={en ? "miel portfolio home" : "miel 포트폴리오 홈"}
          >
            miel<span aria-hidden="true">.</span>
          </a>
          <nav
            className="site-wide-nav"
            aria-label={en ? "Main navigation" : "주요 메뉴"}
          >
            {navLinks}
          </nav>
          <div className="site-actions">
            <a
              className="site-icon"
              href={localPage(locale, "/search/")}
              title={en ? "Search" : "검색"}
              aria-label={en ? "Search" : "검색"}
            >
              <Search size={19} />
            </a>
            <a
              className="site-language"
              lang={other}
              hrefLang={other}
              href={alternatePage(other, pathname, search)}
              aria-label={en ? "한국어로 보기" : "View in English"}
            >
              {en ? "KO" : "EN"}
            </a>
            <button
              className="site-icon"
              onClick={toggleTheme}
              type="button"
              aria-label={themeLabel}
              title={themeLabel}
            >
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <button
              className="site-icon site-menu-toggle"
              type="button"
              ref={toggle}
              aria-expanded={open}
              aria-controls="site-mobile-menu"
              aria-label={
                en
                  ? open
                    ? "Close menu"
                    : "Open menu"
                  : open
                    ? "메뉴 닫기"
                    : "메뉴 열기"
              }
              onClick={() => setOpen(!open)}
            >
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
        <nav
          className="site-mobile-nav"
          hidden={!open}
          id="site-mobile-menu"
          aria-label={en ? "Mobile navigation" : "모바일 메뉴"}
        >
          {navLinks}
        </nav>
      </header>
    </>
  );
}
