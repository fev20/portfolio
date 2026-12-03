// The server build serves /api on this origin. Static hosting has no default API.
export function resolveApiOrigin(configured: string | undefined, staticSite: boolean): string | null {
  if (staticSite) return null;
  const value = configured?.trim();
  if (!value) return "";
  if (value === "/") return "";
  try {
    const endpoint = new URL(value);
    const loopback = ["localhost", "127.0.0.1", "[::1]"].includes(endpoint.hostname);
    if (
      (endpoint.protocol !== "https:" && !(loopback && endpoint.protocol === "http:")) ||
      endpoint.username || endpoint.password || endpoint.pathname !== "/" ||
      endpoint.search || endpoint.hash
    ) return null;
    return endpoint.origin;
  } catch {
    return null;
  }
}

const API_ORIGIN = resolveApiOrigin(import.meta.env.VITE_API_URL, import.meta.env.VITE_STATIC_SITE === "true");
export const authEnabled = import.meta.env.VITE_STATIC_SITE !== "true" && API_ORIGIN !== null;

export type UserRole = "admin" | "sekurity" | "whs";
export type FileProtection = "sekurity" | "whs" | "admin" | false;

const ROLES: UserRole[] = ["admin", "sekurity", "whs"];

export const buildApiUrl = (path: `/api/${string}`) => {
  if (API_ORIGIN === null) throw new Error("Authentication is unavailable on this site");
  return `${API_ORIGIN}${path}`;
};

const isUserRole = (role: unknown): role is UserRole => {
  return typeof role === "string" && ROLES.includes(role as UserRole);
};

export const login = async (
  username: string,
  password: string
): Promise<{ role: UserRole } | null> => {
  if (!authEnabled) return null;
  try {
    const res = await fetch(buildApiUrl("/api/login"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      redirect: "error",
      body: JSON.stringify({ username, password }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (!isUserRole(data.role)) return null;
    return { role: data.role };
  } catch {
    return null;
  }
};

export const verifyAuth = async (): Promise<{
  valid: boolean;
  role?: UserRole;
  username?: string;
} | null> => {
  if (!authEnabled) return { valid: false };
  try {
    const res = await fetch(buildApiUrl("/api/verify"), {
      credentials: "include",
      redirect: "error",
    });
    if (!res.ok) return { valid: false };
    const data = await res.json();
    return {
      valid: data.valid === true,
      role: isUserRole(data.role) ? data.role : undefined,
      username: typeof data.username === "string" ? data.username : undefined,
    };
  } catch {
    return { valid: false };
  }
};

export const logout = async () => {
  if (!authEnabled) return;
  try {
    await fetch(buildApiUrl("/api/logout"), {
      credentials: "include",
      redirect: "error",
      method: "POST",
    });
  } catch {
    /* ignore logout network errors */
  }
  setCachedRole(null);
};

export const canAccess = (
  userRole: UserRole | null,
  protection: FileProtection
): boolean => {
  if (!protection) return true;
  if (!userRole) return false;
  if (userRole === "admin") return true;
  if (protection === "admin") return false;
  return userRole === protection;
};

export const getCachedRole = (): UserRole | null => {
  const role = sessionStorage.getItem("cached_role");
  return isUserRole(role) ? role : null;
};

export const setCachedRole = (role: UserRole | null) => {
  if (role) sessionStorage.setItem("cached_role", role);
  else sessionStorage.removeItem("cached_role");
};
