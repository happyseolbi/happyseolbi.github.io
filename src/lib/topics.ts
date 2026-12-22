// 지역 + 세부 키워드 조합 페이지 (실제 시공현장이 기준 이상 쌓인 조합만 활성화)
// 후보 = 고정 키워드 목록(TOPIC_DEFS) + 본문 분석 결과에서 자동 발견한 조합(discoverTopicDefs)
import type { BlogPost } from "./blog-rss.parse";
import { BUILDING_TYPES, METHODS, PIPE_TYPES, REGION_DEFS, SERVICE_DEFS, WORK_PARTS } from "./seo-taxonomy";

/** 조합 페이지를 활성화할 최소 시공현장 수 (설정값) */
export const TOPIC_MIN_POSTS = 3;
/** 지역별 자동 발견 조합 최대 개수 (과다 생성 방지) */
export const AUTO_TOPIC_MAX_PER_LOC = 12;

export type TopicLocation = { slug: string; name: string; match: (p: BlogPost) => boolean };

export const TOPIC_LOCATIONS: TopicLocation[] = [
  ...REGION_DEFS.map((r) => ({ slug: r.slug, name: r.short, match: (p: BlogPost) => p.regionSlug === r.slug })),
  { slug: "banwol", name: "반월공단", match: (p) => p.parks?.includes("반월공단") ?? false },
  { slug: "sihwa", name: "시화공단", match: (p) => p.parks?.includes("시화공단") ?? false },
];

export type TopicDef = { slug: string; name: string; match: (p: BlogPost) => boolean; auto?: boolean };

const hasPipe = (p: BlogPost, k: string) => p.pipes?.some((x) => x.includes(k)) ?? false;
const hasSvc = (p: BlogPost, ...slugs: string[]) => p.serviceSlugs.some((s) => slugs.includes(s));
const isLeak = (p: BlogPost) => p.serviceNames.some((n) => n.includes("누수"));
const building = (p: BlogPost, ...b: string[]) => !!p.buildingType && b.some((x) => p.buildingType!.includes(x));

/** 고정 조합 (기존 URL 유지 — 슬러그 변경 금지) */
export const TOPIC_DEFS: TopicDef[] = [
  { slug: "naengsu-baegwan", name: "냉수배관공사", match: (p) => hasPipe(p, "냉수배관") },
  { slug: "onsu-baegwan", name: "온수배관공사", match: (p) => hasPipe(p, "온수배관") || hasSvc(p, "onsu-baegwan") },
  { slug: "jucheolgwan", name: "주철관공사", match: (p) => hasPipe(p, "주철관") || hasSvc(p, "jucheolgwan-gyoche", "jucheolgwan-gongsa") },
  { slug: "pb-baegwan", name: "PB배관공사", match: (p) => hasPipe(p, "PB관") || hasSvc(p, "pb-baegwan") },
  { slug: "villa-nusu", name: "빌라누수", match: (p) => building(p, "빌라", "다세대") && isLeak(p) },
  { slug: "apt-nusu", name: "아파트누수", match: (p) => building(p, "아파트") && isLeak(p) },
  { slug: "sangga-nusu", name: "상가누수", match: (p) => building(p, "상가") && isLeak(p) },
  { slug: "factory-nusu", name: "공장누수", match: (p) => building(p, "공장") && isLeak(p) },
  { slug: "cheonjang-nusu", name: "천장누수", match: (p) => p.symptom?.includes("천장") ?? false },
  { slug: "sobyeongi-makhim", name: "소변기막힘", match: (p) => hasSvc(p, "sobyeongi-makhim") },
  { slug: "hwajangsil-nusu", name: "화장실누수", match: (p) => isLeak(p) && (p.parts?.some((x) => x === "화장실" || x === "욕실") ?? false) },
];

// 자동 발견에 쓰지 않는 일반적인 단어 (검색 의도가 불분명)
const GENERIC = new Set(["물", "확인", "현장", "작업", "공사", "누수", "막힘", "배관", "바닥", "벽체", "지하", "밸브", "소켓", "엘보", "티이", "스프링"]);
const MEANINGFUL_SERVICES = SERVICE_DEFS.filter((s) => !GENERIC.has(s.name));

const slugify = (s: string) => s.replace(/\s+/g, "").replace(/[^\p{L}\p{N}-]/gu, "").toLowerCase();

/**
 * 본문 분석 결과(건물유형·서비스·배관종류·공법·작업부위·증상)에서 실제 등장한 값으로만
 * 조합 후보를 만든다. 단어 자체는 미리 정의된 시공 용어 사전에 있는 것만 사용한다.
 */
export function discoverTopicDefs(posts: BlogPost[]): TopicDef[] {
  const defs = new Map<string, TopicDef>();
  const add = (name: string, match: (p: BlogPost) => boolean) => {
    const slug = `auto-${slugify(name)}`;
    if (!defs.has(slug)) defs.set(slug, { slug, name, match, auto: true });
  };
  for (const p of posts) {
    // 건물유형 + 서비스 (예: 빌라누수탐지, 공장하수구고압세척)
    if (p.buildingType && BUILDING_TYPES.includes(p.buildingType) && !GENERIC.has(p.buildingType)) {
      const b = p.buildingType;
      for (const sl of p.serviceSlugs) {
        const s = MEANINGFUL_SERVICES.find((x) => x.slug === sl);
        if (s) add(`${b} ${s.name}`, (q) => q.buildingType === b && q.serviceSlugs.includes(sl));
      }
    }
    // 배관 종류 (예: PPC관공사)
    for (const pipe of p.pipes ?? []) {
      if (PIPE_TYPES.includes(pipe)) add(`${pipe} 공사`, (q) => q.pipes?.includes(pipe) ?? false);
    }
    // 공법·장비 + 대표 서비스 (예: 청음식 탐지 누수탐지)
    const svc = MEANINGFUL_SERVICES.find((x) => x.slug === p.serviceSlugs[0]);
    for (const m of p.methods ?? []) {
      if (svc && METHODS.includes(m) && !GENERIC.has(m)) {
        const sl = svc.slug;
        add(`${m} ${svc.name}`, (q) => (q.methods?.includes(m) ?? false) && q.serviceSlugs.includes(sl));
      }
    }
    // 작업부위 + 증상 (예: 화장실 역류)
    if (p.symptom) {
      const sym = p.symptom;
      for (const part of p.parts ?? []) {
        if (WORK_PARTS.includes(part) && !GENERIC.has(part) && !sym.includes(part)) {
          add(`${part} ${sym}`, (q) => q.symptom === sym && (q.parts?.includes(part) ?? false));
        }
      }
    }
  }
  return [...defs.values()];
}

export type ActiveTopic = { loc: TopicLocation; topic: TopicDef; posts: BlogPost[] };

const key = (ps: BlogPost[]) => ps.map((p) => p.id).sort().join("|");

/** 기준 이상 시공현장이 있는 조합만 반환 (중복 제거·과다 생성 제한 포함) */
export function activeTopics(posts: BlogPost[], locSlug?: string): ActiveTopic[] {
  const auto = discoverTopicDefs(posts);
  const out: ActiveTopic[] = [];
  for (const loc of TOPIC_LOCATIONS) {
    if (locSlug && loc.slug !== locSlug) continue;
    const locPosts = posts.filter(loc.match);
    const seen = new Set<string>();
    // 기존 /area/{지역}/{서비스} 페이지와 동일한 현장 묶음은 제외 (area 우선)
    if (REGION_DEFS.some((r) => r.slug === loc.slug)) {
      for (const s of SERVICE_DEFS) {
        const m = locPosts.filter((p) => p.serviceSlugs.includes(s.slug));
        if (m.length) seen.add(key(m));
      }
    }
    const fixedNames = new Set(TOPIC_DEFS.map((t) => slugify(t.name)));
    // 1) 고정 조합: 기존 URL 유지를 위해 area 중복 검사 없이 그대로 활성화
    for (const topic of TOPIC_DEFS) {
      const matched = locPosts.filter(topic.match);
      if (matched.length >= TOPIC_MIN_POSTS) {
        out.push({ loc, topic, posts: matched });
        seen.add(key(matched));
      }
    }
    // 2) 자동 발견: 현장 수 많은 순 → 동일 현장 묶음 중복 제거 → 지역당 상한
    const cands = auto
      .filter((t) => !fixedNames.has(slugify(t.name)))
      .map((topic) => ({ topic, matched: locPosts.filter(topic.match) }))
      .filter((c) => c.matched.length >= TOPIC_MIN_POSTS)
      .sort((a, b) => b.matched.length - a.matched.length || a.topic.slug.localeCompare(b.topic.slug));
    let n = 0;
    for (const c of cands) {
      if (n >= AUTO_TOPIC_MAX_PER_LOC) break;
      const k = key(c.matched);
      if (seen.has(k)) continue;
      seen.add(k);
      out.push({ loc, topic: c.topic, posts: c.matched });
      n++;
    }
  }
  return out;
}

/** 활성화된 조합만 찾음 (기준 미만·중복·상한 초과면 null) */
export function findTopic(posts: BlogPost[], locSlug: string, topicSlug: string): ActiveTopic | null {
  const slug = decodeURIComponent(topicSlug);
  return activeTopics(posts, locSlug).find((t) => t.topic.slug === slug) ?? null;
}

/** 현장 묶음에서 실제 확인되는 정보만으로 1~3문장 요약 */
export function summarizeTopic(locName: string, topicName: string, posts: BlogPost[]): string {
  const top = (vals: (string | null | undefined)[], n: number) => {
    const c = new Map<string, number>();
    for (const v of vals) if (v) c.set(v, (c.get(v) ?? 0) + 1);
    return [...c.entries()].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k]) => k);
  };
  const svcs = top(posts.flatMap((p) => p.serviceNames), 3);
  const syms = top(posts.map((p) => p.symptom), 2);
  const methods = top(posts.flatMap((p) => p.methods ?? []), 2);
  const buildings = top(posts.map((p) => p.buildingType), 3);
  const s: string[] = [`${locName} 지역에서 실제 진행한 ${topicName} 관련 시공현장 ${posts.length}곳을 모았습니다.`];
  if (svcs.length) s.push(`아래 현장에서는 ${svcs.join(", ")} 작업이 진행되었습니다${methods.length ? ` (${methods.join(", ")} 사용)` : ""}.`);
  const extra: string[] = [];
  if (buildings.length) extra.push(`건물 유형은 ${buildings.join(", ")}`);
  if (syms.length) extra.push(`주요 문제는 ${syms.join(", ")}`);
  if (extra.length) s.push(`${extra.join("이고, ")}입니다.`);
  return s.join(" ");
}
