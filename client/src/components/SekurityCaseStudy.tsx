import type { Locale } from "@/lib/visitorLocale";

export default function SekurityCaseStudy({
  locale,
  siteHref,
}: {
  locale: Locale;
  siteHref?: string;
}) {
  const en = locale === "en";
  const t = (ko: string, english: string) => (en ? english : ko);
  const stages = [
    [
      "01",
      t("Python으로 기본 정책 검토", "Prototype the policies in Python"),
      t(
        "초기 Python·SQLite 코드에서 계정, 문서, 감사 기록과 데모 데이터 분리 구조를 확인했습니다. 저장소의 최초 기록은 2026년 12월 2일(KST)이며, 실제 기획 시작일을 뜻하지는 않습니다.",
        "The Python and SQLite prototype contains account, document, audit and demo-data separation logic. Its first repository record is December 2, 2026 (KST), which does not establish when planning began."
      ),
    ],
    [
      "02",
      t("공개 위키부터 배포", "Publish the public reader"),
      t(
        "AI 도구의 사용량을 고려해 공개 문서 열람부터 구현했습니다. 먼저 읽을 수 있는 결과를 공개하고 인증과 데이터베이스를 후속 단계로 미룬 선택이었습니다. 현재 공개 화면에서는 예시 문서, 본문 검색과 최근 변경 메뉴를 확인할 수 있습니다.",
        "With limited AI usage available, I prioritized a public document reader and deferred authentication and database integration. The public site exposes sample documents, text search and recent changes."
      ),
    ],
    [
      "03",
      t(
        "인증과 권한을 시험 환경에서 확장",
        "Extend authentication in a trial environment"
      ),
      t(
        "12월 5~7일(UTC)의 시험 저장소 기록에서 JavaScript Worker, Firebase 연동, 가입 승인 및 세션 처리의 수정 과정을 확인했습니다. 이 저장소는 시험 버전 저장을 위한 것으로 운영 배포 이력과 구분합니다.",
        "Trial repository commits dated December 5–7 (UTC) record JavaScript Worker, Firebase, membership approval and session changes. These are trial-version records, separate from production deployment history."
      ),
    ],
    [
      "04",
      t(
        "기존 주소와 계정 기능 연결",
        "Connect the reader and account functions"
      ),
      t(
        "동일한 Wiki 주소에서 공개 문서와 가입·로그인 진입점을 연결했습니다. 공개 페이지는 같은 출처에 세션 상태를 조회하고 계정 메뉴를 갱신합니다. Pages와 Worker 사이의 실제 배포 라우트 설정은 추가 확인이 필요합니다.",
        "The existing Wiki address links the public reader to registration and login. The reader requests same-origin session state to update its account menu. The deployed Pages-to-Worker route configuration still needs verification."
      ),
    ],
    [
      "05",
      t(
        "운영 경험을 개선 요구사항으로",
        "Turn usage feedback into improvements"
      ),
      t(
        "프로필 소개, 구성원 관리, 로그인 UX와 화면 배치를 개선 대상으로 다뤘습니다. 시험 코드에는 표시 이름·소개글 검증과 계정 상태 확인이 있습니다. 변경별 운영 반영 여부와 사용자 흐름의 최종 성공 여부는 이 검토에서 검증하지 않았습니다.",
        "Profile introductions, membership management, login UX and layout informed follow-up work. Trial code validates display names and introductions and checks account state. Production rollout and end-to-end success for each change were not verified in this review."
      ),
    ],
  ];
  const problems = [
    [
      t(
        "공개 위키와 인증 시스템 통합",
        "Integrating the reader and authentication"
      ),
      t(
        "기존 주소에서 문서 열람을 유지해야 했습니다.",
        "Document access had to remain at the existing address."
      ),
      t(
        "정적 화면과 세션 기반 기능의 책임이 달랐습니다.",
        "Static content and session-dependent operations have different responsibilities."
      ),
      t(
        "공개 화면에서 같은 출처의 세션 상태를 조회하고 계정 메뉴를 갱신하도록 연결했습니다.",
        "The public shell requests same-origin session state and updates its account menu."
      ),
      t(
        "공개 화면의 연결 코드를 확인했습니다. 배포 라우트와 인증 후 동작은 별도 검증이 남아 있습니다.",
        "The integration is visible in the public shell. Deployment routes and authenticated behavior still require verification."
      ),
    ],
    [
      t("인증과 구성원 자격 분리", "Separating identity from membership"),
      t(
        "이메일 인증만으로 부원 권한을 부여할 수 없었습니다.",
        "Email verification alone could not confer membership."
      ),
      t(
        "신원 확인과 동아리의 가입 승인 정책이 서로 다른 판단이기 때문입니다.",
        "Identity verification and the club’s approval policy are separate decisions."
      ),
      t(
        "Firebase 인증 결과와 내부 가입 상태·역할을 함께 검사하도록 구성했습니다.",
        "The Worker combines Firebase identity results with internal membership state and roles."
      ),
      t(
        "시험 코드에서 승인 상태, 인증된 이메일, 비활성화 여부를 세션 발급 조건으로 확인했습니다.",
        "Trial code checks approval, verified email and disabled state before issuing a member session."
      ),
    ],
    [
      t(
        "운영 데이터를 보호하는 검증",
        "Protecting operational data during verification"
      ),
      t(
        "가입과 권한 변경 검증은 데이터를 바꿀 수 있습니다.",
        "Registration and role-change checks can mutate data."
      ),
      t(
        "운영 환경에서 재현하면 실제 계정과 세션에 영향을 줄 수 있었습니다.",
        "Reproduction in production could affect real accounts and sessions."
      ),
      t(
        "별도의 시험 버전과 합성 데이터 전용 환경을 사용하는 구조를 마련했습니다.",
        "A separate trial-version workflow targets an environment restricted to synthetic data."
      ),
      t(
        "시험 코드의 환경 제한을 확인했습니다. 이번 포트폴리오 작업에서는 운영 DB 접근이나 변경 테스트를 수행하지 않았습니다.",
        "Environment restrictions are present in trial code. This portfolio review did not access the production database or run mutation tests."
      ),
    ],
    [
      t("인증 오류의 원인 좁히기", "Narrowing down authentication failures"),
      t(
        "가입과 로그인 과정의 오류를 분석해야 했습니다.",
        "Registration and login errors required investigation."
      ),
      t(
        "화면 메시지만으로 외부 인증 응답과 내부 계정 상태의 문제를 구별하기 어려웠습니다.",
        "A UI message alone cannot distinguish an identity-provider response from an internal account-state issue."
      ),
      t(
        "시험 저장소에서 단계별 진단 추가와 Firebase 비활성화 상태 기본값 처리 수정 기록을 확인했습니다.",
        "Trial history records diagnostic additions and a fix to the default handling of Firebase disabled state."
      ),
      t(
        "수정 코드가 준비된 사실까지만 확인했습니다. 운영 장애 해결 완료나 로그아웃 오류의 확정 원인으로 주장하지 않습니다.",
        "The evidence establishes preparation of a fix. It does not establish resolution of a production incident or the cause of a logout error."
      ),
    ],
  ];
  return (
    <div className="detail-body seku-case">
      {siteHref && (
        <a
          className="visitor-button primary detail-launch"
          href={siteHref}
          target="_blank"
          rel="noopener noreferrer"
        >
          {t("실제 서비스 방문하기", "Visit live service")} ↗
        </a>
      )}
      <p className="seku-note">
        {t(
          "확인 범위 · 2026년 12월 8일 공개 화면과 초기·시험 저장소를 읽어 검토했습니다. 아래에서 ‘코드 확인’은 운영 환경의 동작 보증을 의미하지 않습니다. 기획 의도와 회고는 프로젝트 담당자의 제공 기록에 기반합니다.",
          "Review scope · Public pages and prototype/trial repositories were reviewed on December 8, 2026. Code inspection does not establish production behavior. Planning decisions and reflections are based on the project lead’s account."
        )}
      </p>
      <nav
        className="seku-toc"
        aria-label={t("사례 연구 목차", "Case study contents")}
      >
        {[
          ["background", t("기획 배경", "Goals")],
          ["timeline", t("개발 과정", "Timeline")],
          ["architecture", t("아키텍처", "Architecture")],
          ["security", t("인증과 권한", "Security")],
          ["problems", t("문제 해결", "Problem solving")],
          ["reflection", t("회고", "Reflection")],
        ].map(([id, label]) => (
          <a key={id} href={`#${id}`}>
            {label}
          </a>
        ))}
      </nav>
      <section id="background">
        <h2>
          {t(
            "지식과 구성원을 함께 관리하기",
            "Managing knowledge and membership together"
          )}
        </h2>
        <p>
          {t(
            "seKUrity의 학습 자료와 활동 기록을 축적하고, 방문자·부원·운영진이 각자의 권한에 맞는 기능을 사용하도록 기획했습니다. 기획, 요구사항 정의, 구조 검토, AI 도구를 통한 구현 관리, 기능 검증과 배포·운영을 주도했습니다. 기존 공개 주소 유지와 무료 인프라 활용을 설계 제약으로 두었습니다.",
            "I planned a platform for seKUrity learning materials, activity records and role-based access for visitors, members and administrators. I led requirements, architecture review, AI-assisted implementation management, validation and operations. Preserving the public address and using free infrastructure were design constraints."
          )}
        </p>
        <ul>
          <li>
            {t(
              "공개 화면 확인 — 비회원 문서 열람, 검색, 가입·로그인 진입점",
              "Observed publicly — guest reading, search, registration and login entry points"
            )}
          </li>
          <li>
            {t(
              "시험 코드 확인 — 가입 신청, 이메일 확인, 승인 조건, 프로필, 역할 검증, 비활성 계정·세션 처리",
              "Inspected in trial code — applications, email verification, approval conditions, profiles, roles and disabled-account/session handling"
            )}
          </li>
          <li>
            {t(
              "추가 검증 — 가입부터 승인 후 로그인까지의 운영 흐름, 재설정 메일 전달, 배포 라우팅, 비용 실측",
              "Further verification — production signup-to-approved-login flow, reset-email delivery, deployment routing and measured costs"
            )}
          </li>
        </ul>
      </section>
      <section id="timeline">
        <h2>{t("단계별 개발 과정", "Development timeline")}</h2>
        <ol className="seku-timeline">
          {stages.map(([n, title, body]) => (
            <li key={n}>
              <span className="seku-step">{n}</span>
              <div>
                <h3>{title}</h3>
                <p>{body}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>
      <section id="architecture">
        <h2>
          {t(
            "시스템 아키텍처와 기술 선택",
            "Architecture and technology choices"
          )}
        </h2>
        <figure className="seku-architecture">
          <div className="seku-node">
            {t("방문자 브라우저", "Visitor browser")}
            {siteHref && <small>HTTPS · {new URL(siteHref).host}</small>}
          </div>
          <div className="seku-arrow" aria-hidden="true">
            ↓
          </div>
          <div className="seku-branches">
            <div className="seku-node">
              <b>Cloudflare Pages</b>
              <small>
                {t("공개 위키 · 정적 콘텐츠", "Public reader · static content")}
              </small>
            </div>
            <div className="seku-node">
              <b>Cloudflare Workers</b>
              <small>
                {t(
                  "요청 처리 · 세션 · 권한 검증",
                  "Requests · sessions · authorization"
                )}
              </small>
            </div>
          </div>
          <p className="seku-flow">
            {t(
              "브라우저 → 같은 출처의 세션 상태 조회 → 계정 메뉴 갱신",
              "Browser → same-origin session request → account menu update"
            )}
          </p>
          <div className="seku-arrow" aria-hidden="true">
            ↓ {t("Worker에서 연결", "Worker connections")}
          </div>
          <div className="seku-branches">
            <div className="seku-node">
              <b>Cloudflare D1</b>
              <small>
                {t(
                  "문서 · 사용자 · 가입 상태 · 변경 기록",
                  "Documents · users · approvals · audit records"
                )}
              </small>
            </div>
            <div className="seku-node">
              <b>Firebase Authentication</b>
              <small>
                {t(
                  "비밀번호 인증 · 이메일 확인",
                  "Password authentication · email verification"
                )}
              </small>
            </div>
          </div>
          <figcaption>
            {t(
              "담당자 설명과 시험 코드에 기반한 논리 구성도입니다. 운영 라우트 설정은 미확인입니다. 시험 Worker는 일부 정적 자산을 자체 포함하므로 모든 정적 요청이 Pages로 향한다고 단정하지 않습니다.",
              "Logical architecture based on the lead’s account and trial code. Production routes remain unverified. The trial Worker embeds some static assets, so static requests do not necessarily all reach Pages."
            )}
          </figcaption>
        </figure>
        <p>
          {t(
            "Pages는 공개 콘텐츠 배포, Workers는 서버 요청과 접근 제어, D1은 SQL 데이터 보관을 담당하도록 구성했습니다. Firebase는 비밀번호와 이메일 인증을 맡고, 동아리의 승인 정책은 내부 데이터로 관리합니다. 관리할 서버를 줄이고 초기 SQLite 경험을 SQL 구조로 이어가는 선택이었습니다. 무료 운영 가능 범위와 실제 사용 비용은 별도 확인이 필요합니다.",
            "Pages serves public content, Workers handles server requests and access control, and D1 stores SQL data. Firebase handles password and email authentication while membership policy remains internal. This reduces server administration and builds on the SQLite prototype. Free-tier suitability and actual costs still need measurement."
          )}
        </p>
      </section>
      <section id="security">
        <h2>
          {t(
            "인증과 권한 부여를 나누다",
            "Separate authentication and authorization"
          )}
        </h2>
        <h3>{t("일반 부원의 가입 흐름", "Member registration flow")}</h3>
        <p className="seku-flow">
          {t(
            "가입 신청 → 이메일 인증 → 인증 상태 전달 → 운영진 승인 → 부원 로그인",
            "Apply → verify email → submit verification state → approval → member login"
          )}
        </p>
        <p>
          {t(
            "시험 코드에서는 승인 전 로그인 시도로 인증 상태를 전달하는 단계가 있습니다. 이메일 인증만으로 구성원 권한이 생기지 않으며, 승인된 가입 신청과 사용자 상태를 서버에서 함께 검사합니다.",
            "Trial code includes a pre-approval login attempt to communicate verification state. Email verification does not confer membership. The server also checks approved membership and user state."
          )}
        </p>
        <h3>Passkey · WebAuthn</h3>
        <p>
          {t(
            "운영진 인증 코드에서는 서버가 발급한 일회성 Challenge와 Origin·RP ID를 확인하고 등록된 공개키로 인증 응답의 서명을 검증합니다. 비밀키는 인증 장치가 보관하며 서버로 전송하지 않습니다. 시험 코드에서 이 검증과 사용자 확인 요구를 확인했습니다.",
            "Administrator authentication checks a server-issued one-time challenge, origin and RP ID, then verifies the response using the registered public key. The authenticator retains the private key. These checks and required user verification are present in trial code."
          )}
        </p>
        <h3>
          {t("서버에서 요청마다 확인", "Check authorization on the server")}
        </h3>
        <p>
          {t(
            "세션 조회 시 만료와 계정 비활성화 상태를 확인하고, 변경 요청에는 역할과 현재 데이터 상태에 대한 조건을 적용합니다. 화면 메뉴는 세션 상태를 반영하지만 접근 허용 여부는 서버가 결정합니다. 이는 코드 검토 결과이며 독립 보안 감사나 운영 환경 전체에 대한 안전성 증명은 아닙니다.",
            "Session lookup checks expiry and disabled accounts. Mutations apply role and current-state conditions. Menus reflect session state while the server decides access. This is a code-review finding, not an independent security audit or assurance for the entire production system."
          )}
        </p>
      </section>
      <section id="problems">
        <h2>{t("기술적 문제 해결", "Technical problem solving")}</h2>
        <div className="seku-problems">
          {problems.map(([title, ...steps]) => (
            <article key={title}>
              <h3>{title}</h3>
              <dl>
                {steps.map((body, i) => (
                  <div key={i}>
                    <dt>
                      {
                        [
                          t("문제 상황", "Problem"),
                          t("원인 분석", "Analysis"),
                          t("해결 과정", "Approach"),
                          t("결과와 확인 범위", "Outcome and scope"),
                        ][i]
                      }
                    </dt>
                    <dd>{body}</dd>
                  </div>
                ))}
              </dl>
            </article>
          ))}
        </div>
      </section>
      <section>
        <h2>
          {t("AI와 함께 개발한 방식", "Working with AI development tools")}
        </h2>
        <div className="seku-branches">
          <div>
            <h3>{t("직접 수행한 역할", "My responsibilities")}</h3>
            <p>
              {t(
                "서비스 목표와 요구사항, 사용자 역할과 정책을 정하고 구조와 개발 방향을 검토했습니다. AI에 구현 요구사항을 전달하고 결과를 검토하며 오류 재현, 개선 우선순위 결정, 배포·운영 환경 관리를 담당했습니다.",
                "I defined goals, requirements, roles and policies, reviewed architecture, directed implementation, reviewed results, reproduced issues, set improvement priorities and managed deployment and operations."
              )}
            </p>
          </div>
          <div>
            <h3>{t("AI 도구가 지원한 역할", "AI tool contributions")}</h3>
            <p>
              {t(
                "요구사항에 따른 코드 구현, 기존 코드 분석, 수정·리팩터링, 오류 원인 분석과 테스트 준비를 지원했습니다. 이 역할 구분은 담당자의 개발 기록에 기반하며 코드 작성 비율이나 자동화된 검증의 완전성을 추정하지 않습니다.",
                "AI tools supported implementation, code analysis, changes and refactoring, debugging and test preparation. This division follows the lead’s account without estimating authorship percentages or claiming exhaustive automated verification."
              )}
            </p>
          </div>
        </div>
      </section>
      <section id="reflection">
        <h2>
          {t(
            "개발 회고 — 어려운 설계 문제를 먼저 검증하기",
            "Reflection — validate difficult design decisions early"
          )}
        </h2>
        <h3>{t("처음의 판단", "The initial decision")}</h3>
        <p>
          {t(
            "사용 가능한 AI 도구의 사용량을 아끼기 위해 공개 위키부터 빠르게 완성하고 인증과 데이터베이스는 나중에 붙이려 했습니다. 눈에 보이는 결과를 먼저 만드는 것이 효율적이라고 판단했습니다.",
            "I initially conserved AI usage by building the public reader first and postponing authentication and database work. Producing a visible result early seemed efficient."
          )}
        </p>
        <h3>
          {t(
            "뒤늦게 드러난 구조적 과제",
            "Structural issues that emerged later"
          )}
        </h3>
        <p>
          {t(
            "인증, 권한, 데이터 저장과 기존 주소 통합은 시스템 전체에 영향을 주었습니다. 단순한 기능 추가로 생각했던 작업에 구조 검토가 필요했고, 남은 AI 사용량이 줄어든 상태에서 복잡한 문제를 검토해야 했습니다.",
            "Authentication, authorization, storage and integration with the existing address affected the whole system. Work I had treated as feature additions required architectural review when less AI usage remained."
          )}
        </p>
        <blockquote>
          {t(
            "제한된 AI 사용량은 중요한 설계 문제에 먼저 배분한다. 후반부에 구조 변경을 유발할 문제를 초기에 찾아 작게 검증한다.",
            "Allocate limited AI usage to important design decisions first. Identify issues that could force later structural changes and validate them with a small early experiment."
          )}
        </blockquote>
        <h3>
          {t("다음 프로젝트에서 바꿀 순서", "What I will change next time")}
        </h3>
        <ol>
          {[
            t(
              "전체 요구사항과 사용자 역할 정리",
              "Map requirements and user roles"
            ),
            t(
              "핵심 아키텍처와 데이터 흐름 설계",
              "Design the core architecture and data flow"
            ),
            t(
              "인증·권한·통합의 위험 요소 검토",
              "Review authentication, authorization and integration risks"
            ),
            t(
              "핵심 흐름의 구현 가능성부터 검증",
              "Validate feasibility of the critical flow"
            ),
            t(
              "단계별 구현과 테스트·배포",
              "Implement in stages, test and deploy"
            ),
            t(
              "운영 피드백으로 지속 개선",
              "Improve using operational feedback"
            ),
          ].map(s => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      </section>
      <section>
        <h2>{t("자료와 남은 확인", "Evidence and remaining verification")}</h2>
        <p>
          {t(
            "초기 Python·SQLite 저장소와 Cloudflare 시험 Worker의 코드 및 커밋을 읽었습니다. 저장소가 비공개여서 공개 소스 링크와 내부 운영 주소는 제공하지 않습니다. 전체 개발 기간, 운영 배포 버전과 시험 코드의 일치, 이메일 전달·가입 승인·세션 종료의 종단 간 결과는 추가 확인이 필요합니다. 운영 데이터나 계정 정보를 이 페이지에 포함하지 않았습니다.",
            "Prototype and Cloudflare trial code and commits were inspected. The repositories are private, so public source links and internal operational addresses are omitted. Full development dates, production-to-trial version correspondence and end-to-end email, approval and session termination results remain to be verified. This page contains no operational records or account data."
          )}
        </p>
      </section>
    </div>
  );
}
