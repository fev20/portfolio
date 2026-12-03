import express, { type CookieOptions, type ErrorRequestHandler, type Request } from "express";
import { createServer } from "http";
import path from "path";
import { existsSync, realpathSync } from "node:fs";
import { lstat } from "node:fs/promises";
import { fileURLToPath } from "url";
import { canAccessRole, loginUser, verifyToken, type UserRole } from "./auth.js";
import cors from "cors";
import publishedProjects from "../client/src/data/catalog-projects.json" with { type: "json" };
import { readPrivateMetadata } from "./file-metadata.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const isProduction = process.env.NODE_ENV === "production";
const AUTH_COOKIE_NAME = "portfolio_token";
const TOKEN_TTL_MS = 15 * 60 * 1000;
const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_MAX_ATTEMPTS = 5;

const defaultAllowedOrigins = ["https://fev20.github.io", "https://miel02.site"];
const allowedOrigins = new Set(
  (process.env.CORS_ORIGINS?.split(",") ?? defaultAllowedOrigins)
    .map((origin) => origin.trim())
    .filter(Boolean)
);

const authCookieOptions: CookieOptions = {
  httpOnly: true,
  maxAge: TOKEN_TTL_MS,
  path: "/",
  sameSite: isProduction ? "none" : "lax",
  secure: isProduction,
};

const protectedFilesPath = process.env.PROTECTED_FILES_DIR
  ? path.resolve(process.env.PROTECTED_FILES_DIR)
  : path.resolve(__dirname, "..", "server", "protected-files");

type LoginAttempt = {
  count: number;
  resetAt: number;
};

const loginAttempts = new Map<string, LoginAttempt>();
let pendingChecks = 0;
const cleanup = setInterval(() => {
  const now = Date.now();
  loginAttempts.forEach((attempt, key) => {
    if (attempt.resetAt <= now) loginAttempts.delete(key);
  });
}, LOGIN_WINDOW_MS).unref();

function getClientKey(req: Request) {
  return req.ip || req.socket.remoteAddress || "unknown";
}

function reserveLoginAttempt(req: Request) {
  const key = getClientKey(req);
  const now = Date.now();
  const attempt = loginAttempts.get(key);
  if (pendingChecks >= 4) return false;
  if (!attempt || attempt.resetAt <= now) {
    if (!attempt && loginAttempts.size >= 4096) return false;
    loginAttempts.set(key, { count: 1, resetAt: now + LOGIN_WINDOW_MS });
    return true;
  }
  if (attempt.count >= LOGIN_MAX_ATTEMPTS) return false;
  attempt.count += 1;
  return true;
}

function clearLoginAttempts(req: Request) {
  loginAttempts.delete(getClientKey(req));
}

function getCookieValue(req: Request, name: string) {
  const cookieHeader = req.headers.cookie;
  if (!cookieHeader) return null;

  for (const cookie of cookieHeader.split(";")) {
    const [rawKey, ...rawValue] = cookie.trim().split("=");
    if (rawKey !== name) continue;
    try {
      return decodeURIComponent(rawValue.join("="));
    } catch {
      return rawValue.join("=");
    }
  }

  return null;
}

function getRequestToken(req: Request) {
  const auth = req.headers.authorization;
  if (auth?.startsWith("Bearer ")) {
    return auth.slice(7);
  }
  return getCookieValue(req, AUTH_COOKIE_NAME);
}

export function createPortfolioApp(staticPath = isProduction
  ? path.resolve(__dirname, "public")
  : path.resolve(__dirname, "..", "dist", "public"), publicIds = new Set(publishedProjects.map(project => project.id))) {
  const app = express();
  app.disable("x-powered-by");
  // Trust forwarded IPs only when the socket peer belongs to a configured proxy.
  app.set("trust proxy", process.env.TRUSTED_PROXY_CIDRS?.split(",").map(ip => ip.trim()).filter(Boolean) ?? false);

  const resolvedPath = (dir: string) => existsSync(dir) ? realpathSync(dir) : dir;
  const configured = process.env.PORTFOLIO_PRIVATE_METADATA;
  if (configured && !path.isAbsolute(configured)) throw new Error("비공개 자료 설정은 절대 경로로 지정하세요.");
  // Keep the bytes mount independent of the access rules packaged by the optional build.
  const fileIndexPath = configured || (path.basename(__dirname) === "server"
    ? path.join(__dirname, "protected-files/metadata.json")
    : path.join(__dirname, "project-file-index.json"));
  for (const privatePath of [protectedFilesPath, fileIndexPath]) {
    const relative = path.relative(resolvedPath(staticPath), resolvedPath(privatePath));
    if (!path.isAbsolute(relative) && relative !== ".." && !relative.startsWith(".." + path.sep)) {
      throw new Error("보호 자료는 공개 파일 경로 밖에 보관하세요.");
    }
  }
  const metadata = readPrivateMetadata(fileIndexPath, publicIds, !configured);
  const protectedFiles = new Map(Object.entries(metadata.roles));
  const projectFiles = metadata.projects;
  if (Object.keys(metadata.roles).some(name => name.toLowerCase() === path.basename(fileIndexPath).toLowerCase())) {
    throw new Error("비공개 설정 파일을 다운로드로 지정할 수 없습니다.");
  }

  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
    res.setHeader("Cross-Origin-Opener-Policy", "same-origin");
    res.setHeader("Content-Security-Policy", "frame-ancestors 'none'; object-src 'none'; base-uri 'self'");
    next();
  });

  app.use("/api", (req, res, next) => {
    res.setHeader("Cache-Control", "private, no-store");
    const origin = req.get("origin");
    const sameOrigin = req.get("sec-fetch-site") === "same-origin" && origin === `${req.protocol}://${req.get("host")}`;
    if (origin !== undefined && !allowedOrigins.has(origin) && !sameOrigin) return res.sendStatus(403);
    if (!origin && req.method === "POST" && (req.headers.cookie || ["same-site", "cross-site"].includes(req.get("sec-fetch-site") ?? ""))) {
      return res.sendStatus(403);
    }
    next();
  }, cors({ origin: true, credentials: true }));

  app.use(express.json({ limit: "10kb", strict: true }));

  app.post("/api/login", async (req, res, next) => {
    if (!reserveLoginAttempt(req)) {
      return res.status(429).json({ message: "로그인 시도가 너무 많습니다. 잠시 후 다시 시도해 주세요." });
    }

    const { username, password } = req.body ?? {};
    if (typeof username !== "string" || typeof password !== "string") {
      return res.status(400).json({ message: "아이디와 비밀번호가 필요합니다." });
    }

    let result;
    pendingChecks++;
    try {
      result = await loginUser(username, password);
    } catch (error) {
      return next(error);
    } finally {
      pendingChecks--;
    }
    if (!result) {
      return res.status(401).json({ message: "아이디 또는 비밀번호가 올바르지 않습니다." });
    }

    clearLoginAttempts(req);
    res.cookie(AUTH_COOKIE_NAME, result.token, authCookieOptions);
    res.json({ role: result.role });
  });

  app.post("/api/logout", (_req, res) => {
    res.clearCookie(AUTH_COOKIE_NAME, {
      httpOnly: true,
      path: authCookieOptions.path,
      sameSite: authCookieOptions.sameSite,
      secure: authCookieOptions.secure,
    });
    res.status(204).end();
  });

  app.get("/api/verify", (req, res) => {
    const token = getRequestToken(req);
    if (!token) {
      return res.status(401).json({ valid: false });
    }

    const payload = verifyToken(token);
    if (!payload) {
      return res.status(401).json({ valid: false });
    }
    res.json({ valid: true, role: payload.role, username: payload.username });
  });

  app.get("/api/projects/:projectId/files", (req, res) => {
    const token = getRequestToken(req);
    const payload = token ? verifyToken(token) : null;
    if (!payload) return res.status(401).json({ valid: false });
    const id = req.params.projectId;
    if (!Object.hasOwn(projectFiles, id)) return res.sendStatus(404);
    const files = projectFiles[id].flatMap(({ fileName, label }) => {
      const role = protectedFiles.get(fileName) as UserRole | undefined;
      return role && canAccessRole(payload.role, role)
        ? [{ name: label, url: "/files/" + encodeURIComponent(fileName), protection: role }]
        : [];
    });
    res.json(files);
  });

  app.get("/api/files/:fileName", async (req, res, next) => {
    const fileName = path.basename(req.params.fileName);
    if (fileName !== req.params.fileName) {
      return res.status(400).json({ message: "잘못된 파일 경로입니다." });
    }

    const token = getRequestToken(req);
    const payload = token ? verifyToken(token) : null;
    if (!payload) {
      return res.status(401).json({ valid: false });
    }
    const requiredRole = protectedFiles.get(fileName);
    if (!requiredRole) {
      return res.status(404).json({ message: "파일을 찾을 수 없습니다." });
    }
    if (!canAccessRole(payload.role, requiredRole as UserRole)) {
      return res.status(403).json({ message: "파일에 접근할 권한이 없습니다." });
    }

    const file = path.join(protectedFilesPath, fileName);
    try {
      const [dirInfo, fileInfo] = await Promise.all([lstat(protectedFilesPath), lstat(file)]);
      if (!dirInfo.isDirectory() || !fileInfo.isFile()) return res.sendStatus(404);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return res.sendStatus(404);
      return next(error);
    }
    res.download(file, fileName, (err) => {
      if (err && !res.headersSent) {
        res.status(404).json({ message: "파일을 찾을 수 없습니다." });
      }
    });
  });

  app.use("/api", (_req, res) => { res.sendStatus(404); });

  app.get("/files/:fileName", (req, res, next) => {
    const fileName = path.basename(req.params.fileName);
    if (protectedFiles.has(fileName)) {
      return res.sendStatus(404);
    }
    next();
  });

  app.use(
    express.static(staticPath, {
      setHeaders(res, file) {
        if (path.extname(file).toLowerCase() === ".pdf") {
          // Public project pages embed their reviewed PDF in a same-origin frame.
          res.setHeader("X-Frame-Options", "SAMEORIGIN");
          res.setHeader("Content-Security-Policy", "frame-ancestors 'self'; object-src 'none'; base-uri 'none'");
        }
      },
    })
  );

  // Unavailable downloads share one response, including private files and ordinary typos.
  app.use("/files", (_req, res) => { res.sendStatus(404); });

  app.get("*", (_req, res) => {
    res.sendFile(path.join(staticPath, "index.html"));
  });

  const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
    if (res.headersSent) return;

    if (err?.type === "entity.parse.failed") {
      res.status(400).json({ message: "잘못된 JSON 요청입니다." });
      return;
    }

    if (err?.type === "entity.too.large") {
      res.sendStatus(413);
      return;
    }
    console.error("Portfolio API request failed.");
    res.status(500).json({ message: "서버 오류가 발생했습니다." });
  };
  app.use(errorHandler);

  return app;
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  const server = createServer(createPortfolioApp());
  server.once("close", () => clearInterval(cleanup));
  server.listen(Number(process.env.PORT || 3000), isProduction ? "0.0.0.0" : "127.0.0.1");
}
