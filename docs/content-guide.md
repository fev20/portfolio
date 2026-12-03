# 공개 콘텐츠 편집 가이드

한국어와 영어 목록, 검색 결과, 정적 페이지는 `client/src/data/catalog.mjs`의 `getCatalog(locale)`를 함께 사용한다. 2026년 12월 3일 검토한 공개 목록에는 프로젝트 25개, 도구 6개, 다운로드 9개가 있다. 대표 작업 전체 목록에는 완료한 프로젝트 2개와 도구 3개의 제작 사례가 있다.

## 수정 전 상태

| 항목 | 상태 | 확인한 내용 |
| --- | --- | --- |
| 공개 프로젝트 목록 | 일부 구현됨 | 24개 중 20개 항목의 소개가 비어 있었다. 개인 GitHub 프로필을 프로젝트 저장소로 연결한 항목과 공개 접근이 되지 않는 저장소 링크 2개가 있었다. |
| 독립 도구 | 구현됨 | Research Desk, RV32I, 코드 지도, RRIP, 마감달력, 모아가 각각 독립 주소에서 열렸다. 홈의 AI 활용 섹션에서 접근했다. |
| 발표·대회 자료 | 구현됨 | 개별 항목에 연결된 공개 PDF 8개와 논문 재현 ZIP 1개를 확인했다. |
| 언어별 공개 소개와 통합 검색 | 누락 | 프로젝트 원본은 한국어 중심이었다. 공통 검색에 사용할 명시적인 발행 목록과 언어별 설명이 없었다. |
| 활동 종료일과 교육 날짜 | 동작 확인 필요 | AND-LAB이 진행 중으로 표시되었다. 반도체 교육의 종료 연도가 시작 연도보다 앞섰다. |

## 프로젝트 소개와 공개 설정

1. `client/src/data/projects.json`에서 기존 `id`를 유지하고 한국어 `title`·`description`, 영어 `titleEn`·`descriptionEn`을 수정한다. 이 네 값이 목록·검색·메타데이터에서 사용하는 원문이다. 공개 대상의 번역이 빠지면 빌드가 해당 필드와 프로젝트 ID를 알려준다.
2. 프로젝트를 공개 목록에 넣을 때 `client/src/data/catalog-projects.json`에 같은 ID, 분류, 태그, 필요한 출처를 등록한다. 링크에는 실제 공개한 프로젝트나 팀 사이트의 최종 HTTPS 주소를 쓴다. 팀의 작업 범위와 개인의 담당 범위를 구분한다.
3. `client/src/data/catalog-downloads.json`에는 검토를 마친 자료의 ID, 소유 프로젝트 또는 도구 ID, 언어별 표시 이름, 주소, 형식을 기록한다. 파일이 공개 자산 목록인 `scripts/public-assets.json`에 있고, 프로젝트 PDF에는 `protection: false`가 명시되어야 한다. 자료를 회수할 때 세 목록을 같은 변경에서 정리한다. 공개 범위가 다른 상태로 배포를 시도하면 검사가 실패한다.
4. `scripts/public-project-copy.mjs`는 발행한 ID에서 네 개의 제목·소개 문자열만 골라낸다. Vite는 브라우저 모듈을 이 결과로 대체한다. 정적 HTML 생성기도 같은 코드를 사용한다. 로컬 편집기에서는 미발행 초안을 미리 볼 수 있다. Pages에서는 발행 ID에 포함된 프로젝트만 기존 상세 화면과 검색에 넘기며, 프로젝트별 미디어 수집에도 같은 기준을 적용한다. 보호 파일 검사는 미발행 초안을 포함한 전체 입력에 적용한다.

기존 프로젝트에 사진·영상이나 긴 기록을 추가할 때는 `projects.json`의 기존 매체 구조를 사용한다. 실제 재생 주소가 있는 영상만 연결한다. 독립적인 팀 성과를 설명할 때 원본 팀 링크를 제공하고, 개인의 세부 역할은 공개 근거가 있을 때 추가한다.

## 도구와 대표 사례

`catalog.mjs`의 `toolRecords`에 도구의 한·영 소개와 근거 링크를 둔다. 공개 프로젝트와 도구 중 실제 결과와 썸네일이 있는 항목을 `featuredIds`에 넣으면 양국어 `/featured/` 목록과 상세 화면이 연결된다. 홈의 최대 3개와 표시 순서는 별도 `homeFeaturedIds`에서 정한다. 제목·소개·이미지·상세 링크는 동일한 공개 레코드에서 읽는다. 대표 사례는 문제, 기술 선택 이유, 진행 과정, 결과, 사람의 역할, AI의 역할, 한계와 다음 검증 범위를 함께 기록한다. AI 활용이 확인되어도 개인이 작성한 코드의 비율이나 검토 시간을 추정하지 않는다.

| 사례 | 공개 근거와 기술적 판단 |
| --- | --- |
| RRIP 캐시 교체 | [ISCA 2010 원 논문](https://jaleels.org/ajaleel/publications/isca2010-rrip.pdf) 그림 3과 식 (1)이 기준이다. [공개 재현 보고서](https://miel02.site/rrip-reproduction/)와 ZIP의 CSV가 재현 범위와 4,667건의 모델 비교를 뒷받침한다. DOOM 화면 크기는 [id Software의 헤더](https://github.com/id-Software/DOOM/blob/master/linuxdoom-1.10/doomdef.h)를 따르는 추가 모의실험이다. 실제 게임이나 장비의 성능 수치는 제시하지 않는다. |
| Python 소스 코드 지도 | [분석기와 테스트](https://github.com/fev20/portfolio/tree/3babe87a98caa2c5bfcbf808aad454cad3ff1c3a/tools/source-code-atlas)가 해석 대상과 한계를 설명한다. [고정된 예제 커밋](https://github.com/asottile/add-trailing-comma/tree/73c775a66303f25cbf03b0c2e3c14e71253f198a)의 저작자와 분석기 제작 주체를 구분한다. 호출 위치와 줄 번호를 보여주되 동적 호출 대상을 단정하지 않는다. |
| RISC-V 실행 실험실 | [예제와 비교 검증기](https://github.com/fev20/portfolio/tree/3babe87a98caa2c5bfcbf808aad454cad3ff1c3a/tools/riscv-lab), [RV32I 명세](https://docs.riscv.org/reference/isa/v20240411/unpriv/rv32.html)가 근거다. 프로젝트 기록의 QEMU 비교는 고정 예제 네 개의 실행 경로에 해당한다. 이번 검증에서 다시 실행한 브라우저 결과와 기존 QEMU 검증을 구분한다. |

다른 세 도구는 방문자가 실제로 사용할 수 있는 기능을 기준으로 소개했다. Research Desk는 작성자가 요구사항을 정하고 AI가 조사·구현·테스트를 맡았다는 기존 제작 기록을 따른다. 마감달력은 작성자의 기간 막대·마감순 구상과 AI 구현을 구분한다. 모아의 웹 데모는 가상 문서 검색을 제공하며 개인 문서 OCR은 Windows 앱 기능으로 설명한다. [Research Desk](https://miel02.site/ai-demo/) · [마감달력](https://miel02.site/deadline-calendar/) · [모아](https://miel02.site/moa-demo/)

## 프로젝트별 근거와 확인할 사항

| 범위 | 기록 근거와 편집 결정 |
| --- | --- |
| ATM 분석, 세종 핵테온 2025·2026, 충청권 대회, KUCTF, 신입 부원 XSS 수업, 암호학 스터디, 제6회 세미나 | 각 프로젝트의 공개 PDF를 연결했다. 편집 시 같은 대회의 다른 연도 자료와 혼동하지 않도록 ID와 파일을 함께 확인한다. 대회 참가와 수상을 구분한다. |
| CORS, 암호 분석 대회, 버그 바운티, msg CTF, 결함 주입 | 기존 공개 프로젝트명과 태그에서 확인되는 주제와 참가 사실을 간단히 적었다. 공개하지 않은 구현, 발견한 취약점, CVE, 수상 실적은 추가 근거가 필요하다. |
| seKUrity 활동, 화이트햇 스쿨 교육·반장·PM, 코딩 동아리 부회장, 보안 점검 협업 | 기존 공개 활동 이력에 적힌 역할과 범위를 따랐다. 개별 프로젝트의 결과와 활동 기간을 확정하려면 별도 공개 기록이나 당사자 확인이 필요하다. |
| seKUrity 홈페이지, React 방탈출 | 이전 소스 링크 두 개가 비로그인 일반 요청에 404를 반환해 제거했다. 소유자가 공개 저장소 주소를 제공하면 다시 연결한다. |
| Balloon Ride, 포트폴리오 | 이전 Balloon Ride 주소의 최종 도착지인 [팀 저장소](https://github.com/KKUKUKEY/balloonride)를 연결했다. 포트폴리오의 프로필 링크를 [실제 저장소](https://github.com/fev20/portfolio)로 교체했다. |
| Embediz | 웹사이트의 기획·제작 기여와 팀의 펌웨어 연구·DOOM 시연을 구분했다. DOOM 프로젝트의 개인 역할은 공개 구성원 명단의 프로젝트 매니저(PM)로 확인했다. 홈캠 MIPS 펌웨어 분석·수정과 DOOM 포팅은 공동 결과로, 팀 웹사이트는 개인이 기획·제작한 작업으로 별도 소개한다. 선행 포팅의 개인별 구현 범위와 후속 Secure Boot 과제의 성과는 추정하지 않는다. [팀 구성원과 역할](https://fev20.github.io/Embediz/members/) · [실기기 시연](https://fev20.github.io/Embediz/projects/doom-camera/#demo) · [팀 포팅 저장소](https://github.com/fev20/WHS4_DOOM_project) · [팀 사이트](https://fev20.github.io/Embediz/) · [웹사이트 저장소](https://github.com/fev20/Embediz) |
| AND-LAB | 하드웨어 조사와 참여 사실은 기존 공개 소개에서, 개인 활동 종료일인 2026년 11월 25일은 작성자의 확인에서 가져왔다. 이 날짜로 팀이나 프로젝트 전체의 종료·성공을 판단하지 않는다. [팀 사이트](https://wtcyj.github.io/and-lab/) |
| 반도체 설계 입문 | 원래 기재된 시작일은 2026년 3월 8일, 종료일은 2025년 6월 9일이었다. K-MOOC에는 2026년 3월 3일~6월 9일 회차가 있으나 공개 강좌 일정만으로 개인 수강 기간을 확정할 수 없어 미확인으로 표시했다. [K-MOOC 강좌](https://www.kmooc.kr/view/course/detail/19557) |

## 주소, 언어와 검색

기본 소개 주소는 `/projects/<id>/`와 `/tools/<id>/`이며 영어는 `/en/`으로 시작한다. 대소문자를 포함한 기존 프로젝트 ID를 유지한다. 여섯 도구의 실행 주소는 `/ai-demo/`, `/riscv-lab/`, `/source-code-atlas/`, `/rrip-reproduction/`, `/deadline-calendar/`, `/moa-demo/`다. 영어 안내에서 도구를 열 때 `?lang=en`으로 복귀 언어를 전달한다. 독립 도구의 본문이나 PDF는 원문 언어를 유지한다.

공개 프로젝트의 필수 제목·요약은 두 언어 모두 작성한다. 근거가 없는 선택 항목은 두 언어에서 생략한다. 자료명·고유명사·공식 기술명은 원래 표기를 유지한다. 검색은 카탈로그에서 제목, 요약, 태그와 공개 사례 설명을 가져온다. 개별 검색 JSON과 메타데이터를 손으로 따로 편집할 필요가 없다.

## 검증

저장소 루트에서 `npm ci --ignore-scripts`, `npm run check`, `npm test`, `npm run build:pages`를 실행한다. 의존성이 이미 설치되어 있으면 첫 단계는 생략할 수 있다. 카탈로그 회귀 검사는 `npm test -- catalog.test.ts`로 별도 실행한다. 공개 여부를 바꾼 파일이나 새 번역을 추가한 경우, 실제 상세 URL과 검색 결과 양쪽에서 확인한다.

2026년 12월 3일 카탈로그에 연결한 외부 출처 14개를 비로그인 GET으로 확인했다. 수정한 주소는 모두 HTTP 200을 반환했다. 다운로드 9개의 URL은 PDF 8개와 ZIP 1개의 콘텐츠 유형을 반환했다. 응답 성공은 자료의 존재를 확인하며 개인 기여나 학습 성과의 독립 증빙이 되지는 않는다.
