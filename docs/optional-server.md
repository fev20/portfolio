# 선택형 Express 서버에서 제한 자료 제공하기

GitHub Pages 배포는 `dist/public/`만 사용한다. 계정별 다운로드가 필요한 별도 Express 배포에서는 아래와 같이 자료를 준비한다.

1. Git에서 제외된 `server/protected-files/`에 실제 자료와 `metadata.json`을 둔다. 다른 위치에 설정 파일을 보관할 경우 빌드 환경의 `PORTFOLIO_PRIVATE_METADATA`에 절대 경로를 지정한다. 개인 자료와 이 설정은 정적 파일 디렉터리 밖에 보관한다.
2. `npm ci --ignore-scripts`와 `npm run build`를 실행한다. 빌드는 공개 프로젝트 ID와 연결된 권한·파일·표시명만 추려 `dist/project-file-index.json`에 기록한다. 새 체크아웃에 기본 설정 파일이 없으면 빈 인덱스로 빌드한다. 설정 오류나 명시적으로 지정한 파일의 누락은 빌드 실패로 처리한다.
3. Express 배포에는 `dist/index.js`, `dist/public/`, 서버 전용 `dist/project-file-index.json`과 런타임 의존성이 필요하다. 서버 프로세스의 `PROTECTED_FILES_DIR`에 자료를 마운트한 디렉터리를 지정할 수 있다. 기본 자료 경로는 저장소의 `server/protected-files/`다.
4. 운영 환경에 `NODE_ENV=production`, 임의로 생성한 32자 이상의 `JWT_SECRET`, 역할별 bcrypt 해시 `ADMIN_PASSWORD_HASH`, `SEKURITY_PASSWORD_HASH`, `WHS_PASSWORD_HASH`를 설정하고 `node dist/index.js`를 실행한다. 운영 세션 쿠키에는 HTTPS가 필요하다. 프런트엔드와 API의 origin이 다르면 빌드할 때 `VITE_API_URL`, 서버에서 `CORS_ORIGINS`를 지정한다.

서버는 시작할 때 권한을 읽는다. 기본 배포에서 권한을 변경하면 빌드한 인덱스를 교체하고 서버를 다시 시작한다. 빌드와 별도로 권한을 관리하려면 실행 환경의 `PORTFOLIO_PRIVATE_METADATA`가 운영자가 공급하는 파일을 가리키도록 설정한다. 이때 해당 파일의 설정이 패키지 인덱스보다 우선한다.

다음 예시는 가상 자료다. 실제 등록 시 `projects`의 키는 공개 카탈로그의 프로젝트 ID와 같아야 한다. 파일명에는 경로 대신 자료 디렉터리 안의 개별 파일 이름을 쓴다.

```json
{
  "version": 1,
  "roles": { "example-paper.pdf": "whs" },
  "projects": {
    "example-project": [
      { "fileName": "example-paper.pdf", "label": "예시 보고서.pdf" }
    ]
  }
}
```

역할은 `whs`, `sekurity`, `admin` 중 하나다. 서버는 목록 요청과 파일 요청에서 각각 세션과 권한을 확인한다. 공개 프로젝트와 연결되지 않은 파일, 등록되지 않은 파일, 설정 파일 자체에는 다운로드 권한이 부여되지 않는다.

API 회귀 검사는 `node --import tsx --test server/api.test.ts`로 실행한다. 브라우저 검사는 일반 빌드 후 `npm --prefix tools/source-code-atlas ci --ignore-scripts`와 `node --import tsx scripts/check-server-downloads.mjs`를 사용한다. 두 검사 모두 임시 계정과 가상 파일을 생성한다. 브라우저 검사에서는 필요한 경우 `ATLAS_CHROME`으로 Chrome 또는 Edge 실행 파일을 지정한다.
