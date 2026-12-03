import { renameSync, rmSync, writeFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { publishedProjectIds } from "../scripts/site-assets.mjs";
import { readPrivateMetadata } from "./file-metadata.ts";

export function buildPrivateFileIndex(root, configured = process.env.PORTFOLIO_PRIVATE_METADATA) {
  if (configured && !path.isAbsolute(configured)) throw new Error("비공개 자료 설정은 절대 경로로 지정하세요.");
  const file = configured || path.join(root, "server/protected-files/metadata.json");
  const index = readPrivateMetadata(file, publishedProjectIds(root), !configured);
  // The optional server artifact is a sibling of the static directory. Pages never builds it.
  const output = path.join(root, "dist/project-file-index.json");
  const temporary = output + "." + randomUUID() + ".tmp";
  try {
    writeFileSync(temporary, JSON.stringify(index), { flag: "wx", mode: 0o600 });
    renameSync(temporary, output);
  } finally {
    rmSync(temporary, { force: true });
  }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  buildPrivateFileIndex(path.resolve(import.meta.dirname, ".."));
}
