import type { BlogPost } from "@/lib/blog-rss.parse";

export type QA = { q: string; a: string };

/** 시공현장 1건: 본문에서 추출된 사실만으로 질문·답변 생성. 정보 없는 질문은 생략. */
export function fieldQA(p: BlogPost): QA[] {
  const out: QA[] = [];
  const place = p.region ? `${p.region}${p.dong ? ` ${p.dong}` : ""}` : null;
  if (place || p.buildingType)
    out.push({ q: "어디에서 발생한 문제인가요?", a: `${[place, p.buildingType].filter(Boolean).join(" ")} 현장입니다.` });
  if (p.symptom) out.push({ q: "어떤 증상이 있었나요?", a: `${p.symptom} 증상이 확인되었습니다.` });
  if (p.parts?.length) out.push({ q: "문제가 확인된 부위는 어디인가요?", a: `${p.parts.join(", ")} 부위입니다.` });
  if (p.methods?.length) out.push({ q: "어떤 방법으로 점검·작업했나요?", a: `${p.methods.join(", ")} 방식으로 진행했습니다.` });
  if (p.serviceNames.length) out.push({ q: "어떤 작업을 진행했나요?", a: `${p.serviceNames.join(", ")} 작업을 진행했습니다.` });
  if (p.pipes?.length) out.push({ q: "어떤 자재·배관이 사용되었나요?", a: `${p.pipes.join(", ")} 관련 작업입니다.` });
  return out;
}

const top = (vals: (string | null | undefined)[], n: number) => {
  const c = new Map<string, number>();
  for (const v of vals) if (v) c.set(v, (c.get(v) ?? 0) + 1);
  return [...c.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k]) => k);
};

/** 여러 현장 묶음(topic): 실제 현장에서 집계된 값만 사용. */
export function groupQA(label: string, posts: BlogPost[]): QA[] {
  const out: QA[] = [];
  if (!posts.length) return out;
  out.push({ q: `${label} 실제 시공현장은 몇 곳인가요?`, a: `이 페이지에 정리된 실제 현장은 ${posts.length}곳입니다.` });
  const syms = top(posts.map((p) => p.symptom), 3);
  if (syms.length) out.push({ q: "주로 어떤 증상이 있었나요?", a: `${syms.join(", ")} 증상이 많았습니다.` });
  const svcs = top(posts.flatMap((p) => p.serviceNames), 3);
  if (svcs.length) out.push({ q: "주로 어떤 작업을 진행했나요?", a: `${svcs.join(", ")} 작업을 진행했습니다.` });
  const methods = top(posts.flatMap((p) => p.methods ?? []), 3);
  if (methods.length) out.push({ q: "어떤 방법으로 점검·작업했나요?", a: `${methods.join(", ")} 방식이 사용되었습니다.` });
  const b = top(posts.map((p) => p.buildingType), 3);
  if (b.length) out.push({ q: "어떤 건물에서 작업했나요?", a: `${b.join(", ")} 현장입니다.` });
  return out;
}

const placeOf = (posts: BlogPost[]) => top(posts.map((p) => p.dong), 3);

/** 지역 페이지: 해당 지역의 실제 시공 이력만 요약. */
export function regionSummary(name: string, posts: BlogPost[]): string[] {
  if (!posts.length) return [];
  const out = [`${name}에서 확인된 행복한설비 실제 시공현장은 ${posts.length}곳입니다.`];
  const svcs = top(posts.flatMap((p) => p.serviceNames), 3);
  const b = top(posts.map((p) => p.buildingType), 3);
  if (svcs.length) out.push(`주로 ${svcs.join(", ")} 작업을 진행했습니다${b.length ? ` (${b.join(", ")} 현장)` : ""}.`);
  const syms = top(posts.map((p) => p.symptom), 3);
  if (syms.length) out.push(`자주 확인된 증상은 ${syms.join(", ")}입니다.`);
  return out;
}

export function regionQA(short: string, posts: BlogPost[]): QA[] {
  const out: QA[] = [];
  if (!posts.length) return out;
  const leak = posts.filter((p) => p.serviceNames.some((s) => s.includes("누수")));
  const leakSvcs = top(leak.flatMap((p) => p.serviceNames.filter((s) => s.includes("누수"))), 3);
  if (leakSvcs.length) out.push({ q: `${short}에서 어떤 누수공사를 진행했나요?`, a: `${short} 지역 누수 관련 현장 ${leak.length}곳에서 ${leakSvcs.join(", ")} 작업을 진행했습니다.` });
  const pipeSvcs = top(posts.flatMap((p) => p.serviceNames.filter((s) => s.includes("배관") || s.includes("관"))), 3);
  if (pipeSvcs.length) out.push({ q: `${short}에서 주로 어떤 배관공사를 진행하나요?`, a: `${short}에서 기록된 배관 작업은 ${pipeSvcs.join(", ")} 순으로 많습니다.` });
  const leakSyms = top(leak.map((p) => p.symptom), 3);
  if (leakSyms.length) out.push({ q: `${short} 지역에서 확인된 주요 누수 유형은 무엇인가요?`, a: `${short} 누수 현장에서는 ${leakSyms.join(", ")} 유형이 확인되었습니다.` });
  const dongs = placeOf(posts);
  if (dongs.length) out.push({ q: `${short} 어느 동네에서 작업 기록이 있나요?`, a: `${dongs.join(", ")} 등에서 시공 기록이 있습니다.` });
  return out;
}

/** 서비스 페이지: 작업 범위와 실제 시공 정보만 요약. */
export function serviceSummary(name: string, posts: BlogPost[]): string[] {
  if (!posts.length) return [];
  const out = [`${name} 관련 실제 시공현장은 ${posts.length}곳이 기록되어 있습니다.`];
  const regs = top(posts.map((p) => p.region), 3);
  if (regs.length) out.push(`작업 지역은 ${regs.join(", ")} 순으로 많습니다.`);
  const m = top(posts.flatMap((p) => p.methods ?? []), 3);
  const pipes = top(posts.flatMap((p) => p.pipes ?? []), 3);
  if (m.length || pipes.length) out.push([m.length && `점검·작업 방법: ${m.join(", ")}`, pipes.length && `관련 자재·배관: ${pipes.join(", ")}`].filter(Boolean).join(" / ") + ".");
  return out;
}

export function serviceQA(name: string, posts: BlogPost[]): QA[] {
  const out: QA[] = [];
  if (!posts.length) return out;
  const m = top(posts.flatMap((p) => p.methods ?? []), 3);
  if (m.length) out.push({ q: `${name}는 어떤 방법으로 진행하나요?`, a: `실제 ${name} 현장에서는 ${m.join(", ")} 방법이 사용되었습니다.` });
  const syms = top(posts.map((p) => p.symptom), 3);
  if (syms.length) out.push({ q: `어떤 증상일 때 ${name}를 진행했나요?`, a: `${syms.join(", ")} 증상이 있던 현장에서 진행했습니다.` });
  const pipes = top(posts.flatMap((p) => p.pipes ?? []), 3);
  if (pipes.length) out.push({ q: `${name}는 어떤 배관·자재에 진행했나요?`, a: `기록된 현장 기준 ${pipes.join(", ")} 관련 작업이 있었습니다.` });
  const parts = top(posts.flatMap((p) => p.parts ?? []), 3);
  if (parts.length) out.push({ q: `${name} 작업 범위는 어디까지인가요?`, a: `실제 현장에서는 ${parts.join(", ")} 부위를 다뤘습니다.` });
  const regs = top(posts.map((p) => p.region), 3);
  if (regs.length) out.push({ q: `${name}는 어느 지역에서 진행했나요?`, a: `${regs.join(", ")} 현장 기록이 있습니다.` });
  return out;
}
