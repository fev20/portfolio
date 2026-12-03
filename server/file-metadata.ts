import { lstatSync, readFileSync } from "node:fs";
import type { UserRole } from "./auth.js";

type Download = { fileName: string; label: string };
type FileMetadata = { version: 1; roles: Record<string, UserRole>; projects: Record<string, Download[]> };

const invalid = () => new Error("비공개 자료 설정의 형식과 권한을 확인하세요.");
const record = (value: unknown): value is Record<string, unknown> =>
  value !== null && typeof value === "object" && !Array.isArray(value);
const empty = (): FileMetadata => ({
  version: 1, roles: Object.create(null), projects: Object.create(null),
});
function safeName(value: string) {
  return value.length > 0 && value.length <= 200 && value === value.trim() &&
    !/[<>:"/\\|?*\x00-\x1f]/.test(value) && !value.startsWith(".") && !value.endsWith(".") &&
    !/^(?:metadata\.json|project-file-index\.json|(?:con|aux|nul|prn|com[1-9]|lpt[1-9])(?:\..*)?)$/i.test(value);
}

export function validatePrivateMetadata(source: unknown, publicIds: Set<string>): FileMetadata {
  if (!record(source) || source.version !== 1 || !record(source.roles) || !record(source.projects)) throw invalid();
  const assigned = new Set<string>();
  for (const [name, role] of Object.entries(source.roles)) {
    const normalized = name.toLowerCase();
    if (!safeName(name) || assigned.has(normalized) || typeof role !== "string" || !["admin", "sekurity", "whs"].includes(role)) throw invalid();
    assigned.add(normalized);
  }
  const result = empty();
  for (const [id, entries] of Object.entries(source.projects)) {
    if (!Array.isArray(entries)) throw invalid();
    const files: Download[] = [];
    const listed = new Set<string>();
    for (const entry of entries) {
      if (!record(entry) || typeof entry.fileName !== "string" || !Object.hasOwn(source.roles, entry.fileName) ||
          typeof entry.label !== "string" || !entry.label.trim() || entry.label.length > 500 || listed.has(entry.fileName)) throw invalid();
      listed.add(entry.fileName);
      if (publicIds.has(id)) {
        result.roles[entry.fileName] = source.roles[entry.fileName] as UserRole;
        files.push({ fileName: entry.fileName, label: entry.label });
      }
    }
    if (files.length) result.projects[id] = files;
  }
  return result;
}

export function readPrivateMetadata(file: string, publicIds: Set<string>, optional: boolean) {
  let input: string;
  try {
    const stat = lstatSync(file);
    if (!stat.isFile() || stat.size > 2 * 1024 * 1024) throw invalid();
    input = readFileSync(file, "utf8");
  } catch (error) {
    if (optional && (error as NodeJS.ErrnoException).code === "ENOENT") return empty();
    throw invalid();
  }
  let source: unknown;
  try { source = JSON.parse(input); } catch { throw invalid(); }
  return validatePrivateMetadata(source, publicIds);
}
