import path from "node:path";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig, loadEnv, normalizePath, type Plugin } from "vite";
import { publicProjects, publishedProjectIds, readJson, secureHtml, stagePublicAssets } from "./site-assets.mjs";
import { readPublicProjectCopy } from "./public-project-copy.mjs";

export function portfolioConfig(root: string, staticSite: boolean) {
  return defineConfig(({ command, mode }) => {
    const client = path.join(root, "client");
    const dataFile = path.join(client, "src/data/projects.json");
    const publicProjectModule = "\0portfolio-public-projects";
    const env = loadEnv(mode, root, "VITE_API_URL");
    let apiOrigin = "";
    if (!staticSite && env.VITE_API_URL && env.VITE_API_URL !== "/") {
      const url = new URL(env.VITE_API_URL);
      if (url.origin !== env.VITE_API_URL.replace(/\/$/, "") ||
          !(url.protocol === "https:" || (url.protocol === "http:" && ["localhost","127.0.0.1","[::1]"].includes(url.hostname)))) {
        throw new Error("API 주소는 유효한 HTTPS origin 또는 로컬 HTTP origin이어야 합니다.");
      }
      apiOrigin = url.origin;
    }
    let release: ReturnType<typeof stagePublicAssets> | undefined;
    const cleanup = () => {
      release?.close();
      release = undefined;
      process.off("exit", cleanup);
    };
    const published: Plugin = {
      name: "portfolio-public-assets",
      enforce: "pre",
      config() {
        release = stagePublicAssets(root, readJson(dataFile));
        process.once("exit", cleanup);
        return { publicDir: release.stage };
      },
      configureServer(server) {
        // Deny private routes even in a fresh checkout where Vite might serve the SPA fallback.
        server.middlewares.use((req, res, next) => {
          const requestPath = (req.url ?? "/").split("?")[0];
          let pathname: string;
          try {
            pathname = path.posix.normalize(decodeURIComponent(requestPath).replaceAll("\\", "/")).toLowerCase();
          } catch {
            res.writeHead(400).end();
            return;
          }
          const privateSource = pathname.endsWith("/src/data/projects.json") ||
            pathname.endsWith("/shared/protected-files.json") ||
            pathname.split("/").some(part => part === "protected-files" || part === "local-editor");
          if (privateSource) {
            res.writeHead(404, { "Cache-Control": "no-store" }).end();
            return;
          }
          next();
        });
        server.middlewares.use("/search-index.json", async (_req, res, next) => {
          try {
            const {getCatalog} = await server.ssrLoadModule("/src/data/catalog.mjs");
            res.setHeader("Content-Type","application/json; charset=utf-8");
            res.end(JSON.stringify({ko:getCatalog("ko").search,en:getCatalog("en").search}));
          } catch (error) { next(error); }
        });
        server.httpServer?.once("close", cleanup);
        const publicationFiles = new Set([
          dataFile, path.join(client, "src/data/catalog-projects.json"), path.join(client, "src/data/catalog-downloads.json"),
          path.join(root, "scripts/public-assets.json"),
        ]);
        server.watcher.add([...publicationFiles, path.join(client, "public")]);
        server.watcher.on("change", file => {
          if (publicationFiles.has(file) || file.startsWith(path.join(client, "public") + path.sep)) {
            void server.restart();
          }
        });
      },
      resolveId(source, importer) {
        if (source === "./projects.json" && importer && normalizePath(importer.split("?")[0]) === normalizePath(path.join(client, "src/data/projects.ts"))) {
          return publicProjectModule;
        }
      },
      load(id) {
        if (id === publicProjectModule) {
          this.addWatchFile(dataFile);
          return "export default " + JSON.stringify(publicProjects(readJson(dataFile), publishedProjectIds(root)));
        }
        const sourcePath = normalizePath(id.split("?")[0]);
        if (sourcePath === normalizePath(path.join(client, "src/data/published-project-copy.mjs"))) {
          this.addWatchFile(dataFile);
          return "export default " + JSON.stringify(readPublicProjectCopy(dataFile));
        }
        // The authored documents and role table have no client-side module form.
        if ([dataFile, path.join(root, "shared/protected-files.json")].some(file => normalizePath(file).toLowerCase() === sourcePath.toLowerCase())) {
          this.error("This source is restricted to the portfolio build process.");
        }
      },
      transformIndexHtml: {
        order: "post",
        handler(html) { return command === "build" ? secureHtml(html, "index.html", apiOrigin) : html; },
      },
      closeBundle() { if (command === "build") cleanup(); },
    };
    return {
      plugins: [published, react(), tailwindcss()],
      root: client, base: "/", envDir: root,
      define: { "import.meta.env.VITE_STATIC_SITE": JSON.stringify(String(staticSite)) },
      resolve: { alias: { "@": path.join(client, "src"), "@shared": path.join(root, "shared") } },
      build: { outDir: path.join(root, "dist/public"), emptyOutDir: true, sourcemap: false },
      server: {
        host: "127.0.0.1", port: 3000, cors: false,
        fs: {
          strict: true,
          allow: [path.join(client, "src"), path.join(client, "index.html"), path.join(root, "shared"), path.join(root, "node_modules")],
          deny: ["**/.*", "**/client/src/data/projects.json", "**/shared/protected-files.json", "**/client/public/**", "**/protected-files/**", "**/local-editor/**", "**/*.pem", "**/*.key"],
        },
      },
      preview: { host: "127.0.0.1" },
    };
  });
}
