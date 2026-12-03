import { useState } from "react";
import { buildApiUrl, type UserRole } from "@/utils/auth";
import LoginModal from "./LoginModal";
import ProtectedDownload from "./ProtectedDownload";

type Download = { name: string; url: string; protection: UserRole };

export default function RestrictedProjectFiles({ projectId }: { projectId: string }) {
  const [files, setFiles] = useState<Download[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [login, setLogin] = useState(false);
  const [error, setError] = useState(false);

  async function loadFiles() {
    setLogin(false);
    setError(false);
    setLoading(true);
    setFiles(null);
    try {
      const response = await fetch(buildApiUrl(`/api/projects/${encodeURIComponent(projectId)}/files`), {
        credentials: "include", cache: "no-store", redirect: "error",
      });
      if (response.status === 401) setLogin(true);
      else if (response.status === 404) setFiles([]);
      else if (response.ok) setFiles(await response.json());
      else setError(true);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <button className="visitor-button ghost" type="button" disabled={loading} onClick={loadFiles}>
        {loading ? "자료 확인 중…" : "내 계정의 자료 확인"}
      </button>
      {error && <p role="alert">자료 목록을 불러오지 못했습니다. 다시 시도해 주세요.</p>}
      {files?.length === 0 && <p role="status">이 계정으로 열람할 수 있는 자료가 없습니다.</p>}
      {Boolean(files?.length) && (
        <ul className="project-files">
          {files?.map(file => (
            <li key={file.url}>
              <ProtectedDownload filename={file.name} url={file.url} protection={file.protection} />
            </li>
          ))}
        </ul>
      )}
      {login && <LoginModal onClose={() => setLogin(false)} onSuccess={loadFiles} />}
    </div>
  );
}
