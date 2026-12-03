import { lazy, Suspense, useEffect } from "react";
import { Router, Route, Switch, useLocation } from "wouter";
import { useHashLocation } from "wouter/use-hash-location";
import { ThemeProvider } from "./contexts/ThemeContext";
import SiteHeader from "./components/SiteHeader";
import ErrorBoundary from "./components/ErrorBoundary";
import Home from "./pages/Home";
import { FeaturedPage } from "./components/FeaturedWork";
import {
  ProjectsPage,
  ToolsPage,
  SearchPage,
  ToolDetailPage,
  EnglishProjectPage,
} from "./pages/PortfolioPages";
import ProjectDetail from "./pages/ProjectDetail";
import NotFound from "./pages/NotFound";
import { pageMeta, siteOrigin } from "./data/pageMeta.mjs";
import { authEnabled } from "./utils/auth";

const DemoDetail = lazy(() => import("./pages/DemoDetail"));
const ActivityDetail = lazy(() => import("./pages/ActivityDetail"));
const EducationDetail = lazy(() => import("./pages/EducationDetail"));
const ExperienceDetail = lazy(() => import("./pages/ExperienceDetail"));
const RequestAccess = lazy(() => import("./pages/RequestAccess"));
const Login =
  import.meta.env.VITE_STATIC_SITE === "true"
    ? RequestAccess
    : lazy(() => import("./pages/Login"));

function VisitorRoutes() {
  const [pathname] = useLocation();
  const locale = /^\/en(?:\/|$)/.test(pathname) ? "en" : "ko";
  useEffect(() => {
    if (import.meta.env.BASE_URL !== "/") return;
    document.documentElement.lang = locale;
    const info = pageMeta(pathname);
    const title =
      info?.title ??
      (locale === "en" ? "Portfolio | miel" : "포트폴리오 | miel");
    document.title = title;
    document
      .querySelector('meta[name="description"]')
      ?.setAttribute("content", info?.summary ?? title);
    for (const [key, value] of Object.entries({
      title,
      description: info?.summary ?? title,
      url: siteOrigin + (info?.href ?? pathname),
      image: siteOrigin + (info?.image ?? "/images/miel-720.webp"),
      locale: locale === "en" ? "en_US" : "ko_KR",
    })) {
      document
        .querySelector('meta[property="og:' + key + '"]')
        ?.setAttribute("content", value);
    }
    document
      .querySelector('link[rel="canonical"]')
      ?.setAttribute("href", siteOrigin + (info?.href ?? pathname));
    // Compatibility pages can be entered without language links and can be left via client navigation.
    for (const lang of ["ko", "en", "x-default"]) {
      let link = document.head.querySelector<HTMLLinkElement>(
        'link[rel="alternate"][hreflang="' + lang + '"]'
      );
      if (!info) {
        link?.remove();
        continue;
      }
      if (!link) {
        link = document.createElement("link");
        link.rel = "alternate";
        link.hreflang = lang;
        document.head.append(link);
      }
      link.href =
        siteOrigin +
        ((lang === "x-default" ? "ko" : lang) === locale
          ? info.href
          : info.alternate);
    }
    const robots = document.head.querySelector<HTMLMetaElement>(
      'meta[name="robots"]'
    );
    if (info) robots?.remove();
    else if (!robots) {
      const tag = document.createElement("meta");
      tag.name = "robots";
      tag.content = "noindex,follow";
      document.head.append(tag);
    }
    const schema = document.querySelector('script[type="application/ld+json"]');
    if (schema)
      schema.textContent = JSON.stringify({
        "@context": "https://schema.org",
        "@type": "WebPage",
        name: title,
        url: siteOrigin + (info?.href ?? pathname),
        inLanguage: locale,
      });
  }, [pathname, locale]);
  const prefix = locale === "en" ? "/en" : "";
  return (
    <>
      <SiteHeader locale={locale} />
      <div id="portfolio-content" tabIndex={-1}>
        <Suspense
          fallback={
            <p role="status">{locale === "en" ? "Loading…" : "불러오는 중…"}</p>
          }
        >
          <Switch>
            <Route path={prefix || "/"}>
              <Home locale={locale} />
            </Route>
            <Route path={prefix + "/featured"}><FeaturedPage locale={locale} /></Route>
            <Route path={prefix + "/projects"}>
              <ProjectsPage locale={locale} />
            </Route>
            <Route path={prefix + "/tools"}>
              <ToolsPage locale={locale} />
            </Route>
            <Route path={prefix + "/search"}>
              <SearchPage locale={locale} />
            </Route>
            <Route path={prefix + "/tools/:id"}>
              <ToolDetailPage locale={locale} />
            </Route>
            <Route path="/en/projects/:id">
              {p => <EnglishProjectPage id={p.id} locale="en" />}
            </Route>
            <Route path="/projects/:id" component={ProjectDetail} />
            <Route path="/project/:id" component={ProjectDetail} />
            <Route path="/demos/:id" component={DemoDetail} />
            <Route
              path="/activity/:category/:item"
              component={ActivityDetail}
            />
            <Route path="/education/:type/:index" component={EducationDetail} />
            <Route path="/experience/:index" component={ExperienceDetail} />
            <Route
              path="/login"
              component={authEnabled ? Login : RequestAccess}
            />
            <Route path="/request-access" component={RequestAccess} />
            <Route component={NotFound} />
          </Switch>
        </Suspense>
      </div>
    </>
  );
}

export default function App({ ssrPath }: { ssrPath?: string }) {
  // A site mounted below the origin root uses fragment routing in its isolated preview.
  const subdirectory = import.meta.env.BASE_URL !== "/";
  return (
    <ErrorBoundary>
      <ThemeProvider>
        <Router
          ssrPath={ssrPath}
          hook={subdirectory ? useHashLocation : undefined}
        >
          <VisitorRoutes />
        </Router>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
