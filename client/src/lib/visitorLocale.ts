export type Locale = "ko" | "en";
export type VisitorProps = { locale?: Locale; params?: unknown };
export function currentLocale(): Locale {
  if (typeof window === "undefined") return "ko";
  const route =
    import.meta.env.BASE_URL === "/"
      ? window.location.pathname
      : window.location.hash.slice(1);
  return /^\/en(?:\/|$)/.test(route) ? "en" : "ko";
}
export function visitorUrl(path: string) {
  const base = import.meta.env.BASE_URL;
  if (base === "/" || !path.startsWith("/") || path.startsWith("//"))
    return path;
  if (
    /^\/(?:en(?:\/|$)|featured(?:\/|$)|projects?(?:\/|$)|tools(?:\/|$)|search(?:\/|$)|demos(?:\/|$)|experience(?:\/|$)|activity(?:\/|$)|education(?:\/|$)|login(?:\/|$)|request-access(?:\/|$)|$)/.test(
      path
    )
  )
    return base + "#" + path;
  return base + path.slice(1);
}
export function localPage(locale: Locale, pathname = "/") {
  return visitorUrl((locale === "en" ? "/en" : "") + pathname);
}
export function homeSection(locale: Locale, section: string) {
  return import.meta.env.BASE_URL === "/"
    ? localPage(locale) + "#" + section
    : import.meta.env.BASE_URL +
        "?section=" +
        section +
        "#" +
        (locale === "en" ? "/en/" : "/");
}
export function alternatePage(
  locale: Locale,
  pathname: string,
  search: string
) {
  const hash =
    typeof window !== "undefined" && import.meta.env.BASE_URL === "/"
      ? window.location.hash
      : "";
  const current = pathname.replace(/^\/en(?=\/|$)/, "") || "/";
  if (locale === "en") {
    for (const [path, section] of [
      ["/demos/", "demos"],
      ["/education/", "education"],
      ["/experience/", "experience"],
      ["/activity/", "about"],
      ["/login", "contact"],
      ["/request-access", "contact"],
    ]) {
      if (current.startsWith(path)) return homeSection(locale, section);
    }
  }
  return (
    localPage(locale, current) +
    (search ? "?" + search.replace(/^\?/, "") : "") +
    hash
  );
}
