import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";

function restoreBookmark() {
  if (import.meta.env.BASE_URL !== "/") return;
  const { pathname, search, hash } = location;
  let path = pathname;
  let suffix = search + hash;
  if (pathname === "/" && /^#\/(?!\/)/.test(hash)) {
    const candidate = hash.slice(1);
    if (/[\\\u0000-\u001f]/.test(candidate)) return;
    const route = new URL(candidate, location.origin);
    if (route.origin !== location.origin) return;
    path = route.pathname;
    suffix = route.search + route.hash;
  }
  if (/^\/project\/[a-z\d-]+\/?$/i.test(path))
    path = path.replace("/project/", "/projects/");
  if (
    /^\/(?:en(?:\/|$)|featured\/?$|projects?\/|tools\/|search\/?$|experience\/|demos\/|education\/|activity\/)/.test(
      path
    ) &&
    !path.endsWith("/")
  )
    path += "/";
  const target = path + suffix;
  if (target !== pathname + search + hash)
    history.replaceState(history.state, "", location.origin + target);
}

restoreBookmark();
window.addEventListener("hashchange", () => {
  if (
    import.meta.env.BASE_URL === "/" &&
    location.pathname === "/" &&
    location.hash.startsWith("#/")
  ) {
    restoreBookmark();
    window.dispatchEvent(new PopStateEvent("popstate"));
  }
});
createRoot(document.getElementById("root")!).render(<App />);
