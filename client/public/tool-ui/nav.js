(() => {
  const nav = document.querySelector(".tool-nav");
  if (!nav) return;
  const query = new URLSearchParams(location.search).get("lang");
  const from = document.referrer ? new URL(document.referrer) : null;
  const english = query === "en" || (query !== "ko" && from?.origin === location.origin && /^\/en(?:\/|$)/.test(from.pathname));
  const back = nav.querySelector("a");
  const note = nav.querySelector(".tool-language");
  const button = nav.querySelector("button");
  const portfolio = new URL(back.href);
  const assetRoot = document.currentScript?.src && new URL("../", document.currentScript.src);
  if (portfolio.origin === location.origin && assetRoot && assetRoot.pathname !== "/") {
    back.href = assetRoot.pathname + (english ? "#/en/tools/" : "#/tools/");
  } else if (english) {
    back.href = portfolio.origin === location.origin ? "/en/tools/" : portfolio.origin + "/en/tools/";
  }
  if (english) {
    nav.lang = "en";
    nav.setAttribute("aria-label", "Portfolio navigation");
    back.textContent = "← Back to portfolio tools";
    note.hidden = false;
  }
  const media = matchMedia("(prefers-color-scheme: dark)");
  function preference() {
    try {
      const value = localStorage.getItem("theme");
      if (value === "dark" || value === "light") return value;
    } catch { /* Storage may be unavailable in a private tab. */ }
    return media.matches ? "dark" : "light";
  }
  function apply(theme) {
    const dark = theme === "dark";
    document.documentElement.dataset.theme = theme;
    button.textContent = english ? "Dark theme" : "다크 모드";
    button.setAttribute("aria-pressed", String(dark));
  }
  button.hidden = false;
  button.addEventListener("click", () => {
    const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
    try { localStorage.setItem("theme", next); } catch { /* Keep the tab usable. */ }
    apply(next);
  });
  media.addEventListener("change", () => apply(preference()));
  window.addEventListener("storage", event => {
    if (event.key === "theme" || event.key === null) apply(preference());
  });
  window.addEventListener("pageshow", () => apply(preference()));
  apply(preference());
})();
