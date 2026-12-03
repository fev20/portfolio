# GitHub Pages 배포 가이드

이 저장소는 `https://miel02.site/`의 도메인 루트에서 포트폴리오를 제공한다. GitHub Actions가 검사를 마친 정적 파일을 Pages에 배포한다. 방문자용 검색과 도구는 별도 서버나 유료 API 없이 동작한다. [포트폴리오 구조와 운영](docs/portfolio-upgrade.md) · [콘텐츠 편집과 출처](docs/content-guide.md)

## 로컬에서 배포본 확인

Node.js 24와 npm을 사용한다. 두 의존성 트리는 각 디렉터리의 `package-lock.json`으로 설치한다. 저장소 루트에서 실행한다.

```sh
npm ci --ignore-scripts
npm --prefix tools/source-code-atlas ci --ignore-scripts
npm run check
npm test
npm run build:pages
node scripts/verify-release.mjs
python scripts/check-static-pages.py
npm run preview
```

미리보기 서버가 출력한 로컬 주소에서 한국어·영어 홈과 프로젝트 상세 페이지를 열고 새로고침한다. 검색 결과의 자료, 도구의 실행·복귀, 이전 해시 북마크를 확인한다. Python 3가 `python3`으로 설치된 환경에서는 `python3 scripts/check-static-pages.py`를 실행한다. 브라우저 회귀 검사와 전후 성능 측정 명령은 운영 문서에 있다. [검증 절차](docs/portfolio-upgrade.md#회귀-검사와-성능-측정)

## 공개 자료 반영

- 프로젝트 소개와 검색 대상은 발행 카탈로그에서 관리한다. 공개해도 되는 PDF·이미지·실행 파일은 검토 후 `scripts/public-assets.json`에 등록한다. 프로젝트 미디어에는 참조 중인 허용 형식·해시 이름의 사진과 영상을 사용한다. [콘텐츠 편집 기준](docs/content-guide.md)
- 보호 자료와 식별정보가 있는 증서 원본은 로컬에 보관한다. 정적 사이트에서는 열람 문의를 제공한다. 제한 열람에 필요한 인증과 비공개 저장소는 별도의 운영 범위다.
- 파일 교체 시 원본, 썸네일, 검색·다운로드 목록, 현재 Git 추적 상태를 함께 점검한다. 이전 공개 커밋이나 외부 복사본에 남은 파일은 현재 배포에서 제외한 후에도 별도의 대응이 필요하다.
- 배포 대상은 `dist/public`이다. 빌드 시 공개 자산을 선별하고 HTML에 적용 가능한 콘텐츠 보안 정책을 삽입한다. 로컬 편집기, 업로드·Git 조작 기능, 서버 실행 파일과 소스맵은 Pages에 올리지 않는다.

## 배포와 운영 확인

1. 현재 저장소의 Pages 게시 소스는 `GitHub Actions`를 사용한다. 저장소를 처음 연결하는 관리자는 **Settings → Pages → Build and deployment**에서 소스를 확인한다.
2. main 대상 PR은 잠금 파일 설치, 의존성 보안 권고, 타입·회귀 검사, 도구 재빌드, HTML·브라우저·배포물 검사를 실행한다. 변경 파일과 검사 결과를 검토하고 기존 저장소 절차로 main에 반영한다. 검사 단계에서는 저장소 읽기 권한만 사용한다.
3. main의 push 또는 main에서 수동으로 실행한 워크플로가 같은 검사를 통과하면 `dist/public`을 업로드한다. 배포 전용 작업이 Pages·OIDC 쓰기 권한을 사용해 해당 산출물을 배포한다. 진행 상태와 대상 커밋은 **Actions → Verify and deploy GitHub Pages**에서 확인한다. [워크플로 정의](.github/workflows/deploy.yml)
4. 배포가 끝난 뒤 운영 주소에서 상세 URL 직접 접근·새로고침, 검색, 다운로드, 기존 도구 주소를 확인한다. `/sitemap.xml`과 공개 소개 HTML 원문에서 운영 도메인의 canonical·언어별 대체 주소를 확인한다. [운영 사이트](https://miel02.site/)

현재 기준 경로는 `/`이다. 도메인이나 하위 경로를 변경해야 하는 경우 Vite의 기준 경로, `client/src/data/pageMeta.mjs`의 사이트 주소, 사이트맵, 404 및 예전 주소 복원, 독립 도구의 복귀 링크와 자산 경로를 함께 검토한다. DNS·도메인 또는 Pages 계정 설정을 변경하려면 해당 관리 권한이 필요하다.
