import downloadRecords from "./catalog-downloads.json" with { type: "json" };
import projectRecords from "./catalog-projects.json" with { type: "json" };
import publicProjectCopy from "./published-project-copy.mjs";

// Explicit public publication list shared by the static build and the browser.
const pair = (ko, en) => ({ ko, en });
const repository = "https://github.com/fev20/portfolio";
const tree = repository + "/tree/3babe87a98caa2c5bfcbf808aad454cad3ff1c3a/";
const source = (label, href) => ({ label, href });
const sourceCode = pair("소스 코드", "Source code");
const categories = {
  research: pair("보안 연구", "Security research"),
  contest: pair("보안 대회", "Security competitions"),
  education: pair("교육·발표", "Education and talks"),
  web: pair("웹 개발", "Web development"),
  hardware: pair("임베디드·하드웨어", "Embedded and hardware"),
  community: pair("협업·운영", "Collaboration and leadership"),
};

const toolRecords = [
  {
    id: "rrip-reproduction", title: pair("RRIP 캐시 교체 논문 재현", "Reproducing RRIP cache replacement"),
    summary: pair("자주 쓰던 블록 사이에 순차 읽기를 끼워 넣고 세 캐시 정책이 무엇을 남기는지 비교합니다.",
      "Step through a scan between repeated accesses and compare which blocks survive under three cache replacement policies."),
    tags: ["Cache", "RRIP", "Python", "LRU", "NRU"], role: pair("AI 활용 논문 재현", "AI-assisted paper reproduction"),
    problem: pair("한 번만 읽는 블록이 연이어 들어오면 자주 찾던 블록도 캐시에서 사라질까요?",
      "When a stream of one-off reads enters a cache, do frequently used blocks survive?"),
    process: pair("논문 그림 3의 접근 순서를 고정하고 LRU·NRU·SRRIP-HP의 슬롯 상태를 한 단계씩 비교했습니다. 이어 캐시 크기와 상태 비트 수를 바꿔 식 (1)을 확인했습니다.",
      "Replayed the access sequence from Figure 3 for LRU, NRU and SRRIP-HP, then varied cache size and state bits to check Equation (1)."),
    technology: pair("Python으로 동일한 접근 순서를 세 정책에 반복 적용해 결과를 CSV에 남겼습니다. HTML 표는 한 단계에서 각 정책의 교체 결정을 나란히 읽는 데 쓰입니다.",
      "Python applies the same access sequence to all three policies and saves the results as CSV. An HTML table lets readers compare eviction decisions at a single step."),
    result: pair("공개 보고서의 SRRIP-HP 실험 4,667건에서 활성 블록 유지 여부가 식 (1)의 예측과 일치했습니다. 단계별 표와 원자료 CSV를 확인할 수 있습니다.",
      "Across 4,667 published SRRIP-HP cases, active-block retention agreed with Equation (1). The report includes a step-by-step table and the underlying CSV files."),
    contribution: pair("포트폴리오에 재현 결과와 실행 코드를 공개했습니다. RRIP 알고리즘과 비교 기준은 Jaleel 외 연구진의 결과입니다.",
      "The portfolio publishes the reproduction and its executable source. The RRIP algorithm and reference results are the work of Jaleel and colleagues."),
    aiUse: pair("AI가 그림 3·식 (1)의 재현과 DOOM 화면 크기를 가정한 추가 모의실험을 구현했습니다.",
      "AI implemented the Figure 3 and Equation (1) reproduction and a separate simulation based on a DOOM-sized framebuffer."),
    limitation: pair("실제 CPU나 게임의 성능을 측정한 실험은 아닙니다. NRU 초기 비트에 관한 원문과 도식의 차이는 보고서에 명시했습니다.",
      "The experiments use a cache model. The report documents a discrepancy between the paper’s text and diagram for the NRU insertion bit. It does not measure CPU or game performance."),
    nextStep: pair("실제 워크로드 성능까지 비교하려면 접근 추적 자료와 측정 환경을 별도로 정해야 합니다.",
      "Comparing workload performance would require memory-access traces and a specified measurement setup."),
    evidence: pair("원 논문 §4, 단계별 상태표, 재현 코드 및 결과 CSV", "Section 4 of the paper, per-step states, reproduction code and CSV results"),
    links: [source(pair("ISCA 2010 원 논문", "Original ISCA 2010 paper"), "https://jaleels.org/ajaleel/publications/isca2010-rrip.pdf"),
      source(pair("DOOM 화면 크기 정의", "DOOM framebuffer dimensions"), "https://github.com/id-Software/DOOM/blob/master/linuxdoom-1.10/doomdef.h")],
  },
  {
    id: "source-code-atlas", title: pair("Python 소스 코드 지도", "Python Source Code Atlas"),
    summary: pair("함수 호출 지도를 따라가며 연결선의 근거가 되는 소스와 줄 번호를 나란히 봅니다.",
      "Follow a Python call graph and inspect the source lines behind each connection."),
    tags: ["Python", "Static analysis", "AST", "Lezer"], role: pair("AI 활용 브라우저 도구", "AI-assisted browser tool"),
    problem: pair("처음 보는 Python 프로젝트에서 특정 함수가 어디에서 호출되는지 어떻게 확인할 수 있을까요?",
      "In an unfamiliar Python project, where is a particular function called, and which source line supports the answer?"),
    process: pair("Lezer가 읽은 구문 트리에서 함수 정의와 호출을 모아 모듈·별칭·상대 import를 연결했습니다. 확인한 호출과 대상을 정하지 못한 호출을 구분해서 표시합니다.",
      "The analyzer collects definitions and calls from Lezer syntax trees and resolves modules, aliases and relative imports. The graph distinguishes resolved calls from uncertain ones."),
    technology: pair("Lezer의 구문 트리는 함수 정의와 호출 위치를 원문 줄에 대응시킵니다. 분석은 Web Worker에서 수행해 로컬 파일을 서버로 보내지 않습니다.",
      "Lezer syntax trees retain source positions for definitions and calls. A Web Worker analyzes local files within the browser."),
    result: pair("고정된 공개 예제에서 함수까지의 경로를 따라가 원본 커밋의 해당 줄을 열 수 있습니다. 로컬 폴더에서도 분석과 탐색은 브라우저 안에서 진행됩니다.",
      "The bundled example links call paths to exact lines in a pinned public commit. Local-folder analysis also runs entirely in the browser."),
    contribution: pair("포트폴리오에 분석 도구와 검증 자료를 공개했습니다. 예제 Python 코드는 asottile/add-trailing-comma에서 가져왔습니다.",
      "The portfolio publishes the analyzer and its checks. The example Python program comes from asottile/add-trailing-comma."),
    aiUse: pair("포트폴리오의 AI 활용 제작 사례입니다. 공개 기록은 개별 구현·검증 단계별 사람과 AI의 분담까지 밝히지 않습니다.",
      "The portfolio identifies this as AI-assisted development. The public record does not assign individual implementation or review steps to a person or model."),
    limitation: pair("정적 분석으로 동적 호출을 모두 확정할 수 없습니다. 큰 그래프는 선택 경로 주변부터 표시합니다.",
      "Static analysis cannot resolve every dynamic call. For large graphs, the view starts with the area around the selected path."),
    nextStep: pair("확정할 수 없는 연결은 근거 패널의 호출 위치를 열어 원문에서 직접 확인할 수 있습니다.",
      "For an unresolved connection, the evidence panel points to the call site for manual inspection."),
    evidence: pair("분석기·테스트, 고정 커밋의 예제 소스, 호출 위치와 줄 번호", "Analyzer and tests, pinned example source, call sites and line numbers"),
    links: [source(pair("분석기 설명과 테스트", "Analyzer documentation and tests"), tree + "tools/source-code-atlas"),
      source(pair("예제 원본 커밋", "Upstream example commit"), "https://github.com/asottile/add-trailing-comma/tree/73c775a66303f25cbf03b0c2e3c14e71253f198a")],
  },
  {
    id: "riscv-lab", title: pair("RISC-V 실행 실험실", "RISC-V execution lab"),
    summary: pair("RV32I 명령을 하나씩 실행해 배열 합계와 함수 호출이 레지스터·메모리를 어떻게 바꾸는지 봅니다.",
      "Step through RV32I instructions to see how array sums and function calls change registers and memory."),
    tags: ["RISC-V", "RV32I", "QEMU", "Assembly"], role: pair("AI 활용 명령 실행기", "AI-assisted instruction emulator"),
    problem: pair("C 코드의 한 줄이 실행되는 동안 프로그램 카운터, 레지스터, 메모리에는 어떤 변화가 생길까요?",
      "What happens to the program counter, registers and memory while a line of C executes?"),
    process: pair("고정 예제를 RV32I로 컴파일해 명령을 해석하고, 실행 위치와 대응 소스 줄을 함께 표시했습니다. 프로젝트의 검증기는 같은 ELF의 QEMU 추적을 비교합니다.",
      "Compiled fixed examples to RV32I and displayed their source lines alongside instruction state. The project’s verifier compares execution against a QEMU trace of the same ELF."),
    technology: pair("GCC와 objdump로 예제의 기계어와 줄 정보를 만듭니다. QEMU를 독립 비교 기준으로 삼아 브라우저 실행 결과를 확인합니다.",
      "GCC and objdump provide machine code and source-line mappings. QEMU provides an independent reference for checking the browser emulator."),
    result: pair("배열 합계·스택·바이트 복사·경계값 예제의 종료값은 각각 21·29·6·42입니다. 각 예제를 중간에 멈추고 레지스터와 결과 버퍼를 읽을 수 있습니다.",
      "The sum, stack, byte-copy and edge-case examples exit with 21, 29, 6 and 42 respectively. Each can be paused to inspect register values and its output buffer."),
    contribution: pair("포트폴리오에 고정 예제와 검증 가능한 실행 도구를 공개했습니다. 명령의 의미는 RISC-V 명세에 따릅니다.",
      "The portfolio publishes the fixed examples and a verifiable execution tool. Instruction semantics follow the RISC-V specification."),
    aiUse: pair("기존 제작 기록은 실행기 구현과 QEMU 결과 대조를 AI의 작업으로 명시합니다.",
      "The original project notes credit AI with implementing the emulator and comparing its behavior with QEMU."),
    limitation: pair("네 예제의 RV32I 사용자 모드 실행 경로를 검증했습니다. 운영체제 부팅, 사용자 바이너리 업로드, 추가 명령 집합은 지원 범위 밖입니다.",
      "Verification covers the user-mode paths exercised by four RV32I examples. Operating-system boot, uploaded binaries and additional instruction sets are outside its scope."),
    nextStep: pair("다른 명령이나 실행 경로까지 다루려면 해당 경로를 지나는 예제와 독립 비교 추적을 추가해야 합니다.",
      "Extending coverage would require examples exercising additional instruction paths and matching independent traces."),
    evidence: pair("고정 예제 소스, QEMU 비교 검증기, RV32I 명세", "Fixed example source, QEMU comparison verifier and the RV32I specification"),
    links: [source(pair("예제와 QEMU 검증 자료", "Examples and QEMU verification"), tree + "tools/riscv-lab"),
      source(pair("RV32I 공식 명세", "Official RV32I specification"), "https://docs.riscv.org/reference/isa/v20240411/unpriv/rv32.html")],
  },
  {
    id: "ai-demo", title: pair("Miel Research Desk", "Miel Research Desk"),
    summary: pair("노트 링크를 점검하고, 연구 기록 예제를 정리하고, 펌웨어의 헤더와 바이트를 비교하는 연구용 도구입니다.",
      "A research desk for checking note links, organizing sample research records and comparing firmware headers and bytes."),
    tags: ["Markdown", "Firmware", "Research"], role: pair("요구사항 정의", "Requirements definition"),
    contribution: pair("필요한 노트·기록·파일 비교 기능을 정했습니다.", "Defined the note, record and file-comparison requirements."),
    aiUse: pair("AI가 조사·구현·테스트를 맡았습니다.", "AI handled research, implementation and testing."),
    evidence: pair("동작하는 데모와 연구 도구 소스", "Working demo and published tool source"),
    links: [source(sourceCode, tree + "client/public/ai-demo")],
  },
  {
    id: "deadline-calendar", title: pair("마감달력", "Deadline calendar"),
    summary: pair("여러 날에 걸친 일정을 달력 위의 막대로 표시하고 중요한 마감을 고정합니다.",
      "Display multi-day tasks as calendar bars and pin important deadlines."),
    tags: ["Calendar", "Planning"], role: pair("화면·동작 구상", "Interaction planning"),
    contribution: pair("여러 날에 걸친 일정과 남은 시간을 한눈에 확인할 수 있는 흐름을 구상했습니다.",
      "Planned a way to see a task’s duration and remaining time together."),
    aiUse: pair("기존 제작 기록은 화면 구상 후 AI로 구현한 사례로 소개합니다.",
      "The original notes describe an AI-assisted implementation following the initial design."),
    evidence: pair("공개 달력 데모와 인터페이스 소스", "Public calendar demo and interface source"),
    links: [source(sourceCode, tree + "client/public/deadline-calendar")],
  },
  {
    id: "moa-demo", title: pair("모아 자료 검색", "Moa document search"),
    summary: pair("파일명이 기억나지 않을 때 가상 자료의 본문을 검색하고 일치하는 페이지를 여는 흐름을 체험합니다.",
      "Search a sample document collection by remembered text and open the matching page."),
    tags: ["Search", "OCR", "PDF"], role: pair("검색 흐름 구상", "Search experience design"),
    contribution: pair("파일명 대신 기억나는 본문으로 자료를 찾는 흐름을 구상했습니다.",
      "Designed a search flow for finding a file by remembered content."),
    aiUse: pair("기존 기록은 AI 활용 제작 사례로 소개합니다. 세부 기능별 작업 분담은 공개 기록에서 확인되지 않습니다.",
      "The original record identifies this as AI-assisted. It does not specify who implemented each feature."),
    limitation: pair("웹 데모는 가상 자료를 이용합니다. 개인 문서의 OCR과 색인은 Windows 앱의 기능입니다.",
      "The web demo uses sample documents. OCR and indexing of personal files belong to the Windows application."),
    evidence: pair("가상 자료로 구성된 웹 데모와 소스", "Web demo with sample records and public source"),
    links: [source(sourceCode, tree + "client/public/moa-demo")],
  },
];

// Only completed public cases with evidence and a reviewed thumbnail enter either collection.
const featuredIds = ["homecam-doom", "embediz-research-website", "sekurity-wiki"];
const homeFeaturedIds = featuredIds;
// Keep existing case thumbnails independent of the featured selection.
const thumbnailIds = [...featuredIds, "source-code-atlas", "riscv-lab", "rrip-reproduction"];
const caseFields = ["role", "period", "status", "evidence", "problem", "technology", "process", "result", "limitation", "nextStep", "contribution", "aiUse"];

export function getCatalog(locale = "ko") {
  if (locale !== "ko" && locale !== "en") throw new TypeError("Unsupported portfolio language");
  const prefix = locale === "en" ? "/en" : "";
  const downloads = downloadRecords.map(record => ({
    id: record.id, owner: record.owner, title: record.title[locale],
    summary: record.tags.includes("ZIP") ? pair("재현 코드와 CSV 파일", "Reproduction code and CSV data")[locale] : pair("공개 PDF 자료", "Public PDF document")[locale],
    href: record.href, tags: record.tags,
  }));
  function localize(record, kind) {
    const item = {
      id: record.id, kind, title: record.title[locale], summary: record.summary[locale],
      href: `${prefix}/${kind === "tool" ? "tools" : "projects"}/${record.id}/`,
      tags: record.tags, category: kind === "tool" ? pair("브라우저 도구", "Browser tools")[locale] : categories[record.category][locale],
      links: (record.links ?? []).map(link => ({ label: link.label[locale], href: link.href })),
      downloads: downloads.filter(download => download.owner === record.id),
    };
    if (record.topics) {
      item.topics = record.topics.map(topic => ({
        title: topic.title[locale], period: topic.period[locale], summary: topic.summary[locale],
      }));
    }
    if (record.siteHref) item.siteHref = record.siteHref;
    if (record.demoId) item.demoHref = "/demos/" + encodeURIComponent(record.demoId) + "/";
    if (thumbnailIds.includes(record.id)) item.image = "/images/featured/" + record.id + (record.id === "sekurity-wiki" ? ".svg" : ".webp");
    for (const field of caseFields) if (record[field]) item[field] = record[field][locale];
    if (kind === "tool") item.actionHref = "/" + record.id + "/" + (locale === "en" ? "?lang=en" : "");
    return item;
  }
  const projects = projectRecords.map(record => localize({ ...record, ...publicProjectCopy[record.id] }, "project"));
  const tools = toolRecords.map(record => localize(record, "tool"));
  const entries = new Map([...projects, ...tools].map(record => [record.id, record]));
  const featured = featuredIds.map(id => {
    const entry = entries.get(id);
    if (!entry?.image || !entry.result) throw new Error("Featured work requires a published result and thumbnail: " + id);
    return entry;
  });
  const homeFeatured = homeFeaturedIds.map(id => {
    const entry = featured.find(work => work.id === id);
    if (!entry) throw new Error("Home selection is outside the featured collection: " + id);
    return entry;
  });
  const search = [
    ...projects, ...tools, ...downloads.map(download => ({ ...download, kind: "download" })),
  ].map(item => ({
    id: item.id, kind: item.kind, title: item.title, summary: item.summary, href: item.href, tags: item.tags,
    description: [
      item.category, ...caseFields.map(field => item[field]),
      ...(item.topics ?? []).flatMap(topic => [topic.title, topic.period, topic.summary]),
    ].filter(Boolean).join(" "),
  }));
  return { projects, tools, featured, homeFeatured, downloads, search };
}
