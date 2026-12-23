// 관리자가 등록한 시공사례(field_cases 테이블)를 기존 시공현장 목록(BlogPost)에 합친다.
// vite.config.ts에서도 불러오므로 상대 경로만 쓰고 import.meta.env / process.env를 읽지 않는다.
import { parseRss, type BlogPost } from "./blog-rss.parse";
import { findRegion, findServices } from "./seo-taxonomy";
import { caseImages } from "./case-images";

export type FieldCase = {
  id: string;
  title: string;
  region: string | null;
  work_type: string | null;
  building_type: string | null;
  work_date: string;
  image_url: string | null;
  /** 추가 시공 사진 */
  image_urls: string[];
  /** 상세 지역(동네) */
  dong?: string | null;
  symptom?: string | null;
  cause?: string | null;
  method?: string | null;
  materials?: string | null;
  /** 네이버에서 옮겨 온 글의 기존 주소. 제목을 고쳐도 주소가 바뀌지 않게 한다. */
  slug?: string | null;
  content: string;
  naver_url: string | null;
};

const COLUMNS = "id,title,region,work_type,building_type,work_date,image_url,image_urls,content,naver_url,dong,symptom,cause,method,materials,slug";
const PAGE = 500;

/** 공개 상태 사례만 읽는다. 응답 상한을 넘겨도 빠지는 글이 없도록 끝까지 읽는다. */
export async function fetchFieldCases(url: string, key: string): Promise<FieldCase[]> {
  const base = url.replace(/\/+$/, "");
  const rows: FieldCase[] = [];
  for (;;) {
    const res = await fetch(
      `${base}/rest/v1/field_cases?select=${COLUMNS}&status=eq.published&order=work_date.desc,id.asc&limit=${PAGE}&offset=${rows.length}`,
      { headers: { apikey: key } },
    );
    if (!res.ok) throw new Error(`field_cases fetch failed: ${res.status}`);
    const page = (await res.json()) as FieldCase[];
    rows.push(...page);
    if (page.length < PAGE) return rows;
  }
}

/** 관리자가 "승인된 사례만 표시"를 켰는지. 켜져 있으면 네이버 글을 직접 보여 주지 않는다. */
export async function fetchCasesOnly(url: string, key: string): Promise<boolean> {
  const res = await fetch(`${url.replace(/\/+$/, "")}/rest/v1/site_settings?select=cases_only&limit=1`, {
    headers: { apikey: key },
  });
  if (!res.ok) throw new Error(`site_settings fetch failed: ${res.status}`);
  const rows = (await res.json()) as Array<{ cases_only: boolean }>;
  return rows[0]?.cases_only === true;
}

/** 시공 내용 뒤에 원인·작업 방법·자재를 덧붙인 상세 페이지 본문. 비어 있는 항목은 넣지 않는다. */
export function caseBody(c: FieldCase): string {
  const extra = [
    c.cause ? `문제 원인: ${c.cause.trim()}` : null,
    c.method ? `작업 방법: ${c.method.trim()}` : null,
    c.materials ? `사용 자재: ${c.materials.trim()}` : null,
  ].filter((x): x is string => x !== null);
  return [c.content.trim(), extra.join("\n")].filter(Boolean).join("\n\n");
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const uniq = (list: string[]) => [...new Set(list)];

/** 저장된 사례를 RSS 글과 같은 분석기로 변환한다. 관리자가 입력한 지역·작업·건물 값이 우선한다. */
export function caseToPost(c: FieldCase): BlogPost | null {
  const extra = [c.region, c.dong, c.work_type, c.building_type, c.symptom, c.cause, c.method, c.materials].filter(Boolean).join(" ");
  const first = caseImages(c)[0];
  const img = first ? `<img src="${first.replace(/"/g, "%22")}">` : "";
  const xml =
    `<item><title>${esc(c.title)}</title><link>${esc(c.naver_url ?? "")}</link>` +
    `<pubDate>${c.work_date}T12:00:00+09:00</pubDate>` +
    `<description>${esc(`${img}${c.content} ${extra}`)}</description></item>`;
  const parsed = parseRss(xml)[0];
  if (!parsed) return null;

  const text = c.content.trim();
  const body = caseBody(c);
  const regionDef = c.region ? findRegion(c.region) : null;
  const services = c.work_type ? findServices(c.work_type) : [];
  const images = caseImages(c);
  const ownNames = services.length > 0 ? services.map((s) => s.name) : c.work_type ? [c.work_type] : [];

  return {
    ...parsed,
    id: `case-${c.id}`,
    image: images[0] ?? null,
    images,
    excerpt: text.replace(/\s+/g, " ").slice(0, 120),
    summary: body,
    slug: c.slug || parsed.slug,
    dong: c.dong ?? parsed.dong,
    symptom: c.symptom ?? parsed.symptom,
    region: regionDef?.short ?? c.region ?? parsed.region,
    regionSlug: regionDef?.slug ?? parsed.regionSlug,
    workType: ownNames[0] ?? parsed.workType,
    serviceSlugs: uniq([...services.map((s) => s.slug), ...parsed.serviceSlugs]),
    serviceNames: uniq([...ownNames, ...parsed.serviceNames]),
    buildingType: c.building_type ?? parsed.buildingType,
  };
}

/**
 * RSS 글 + 저장된 사례. 같은 네이버 글번호면 저장된 사례가 RSS 글을 대신하고 주소(slug)는 유지한다.
 * 주소가 겹치면 저장된 사례 쪽에 식별자를 붙인다.
 */
export function mergeCases(rssPosts: BlogPost[], cases: FieldCase[]): BlogPost[] {
  const rssByPostId = new Map(rssPosts.filter((p) => p.postId).map((p) => [p.postId, p]));
  const replaced = new Set<string>();
  const casePosts: Array<{ post: BlogPost; caseId: string }> = [];
  for (const c of cases) {
    const post = caseToPost(c);
    if (!post) continue;
    const original = post.postId ? rssByPostId.get(post.postId) : undefined;
    if (original && !replaced.has(original.postId)) {
      replaced.add(original.postId);
      post.slug = original.slug;
    }
    casePosts.push({ post, caseId: c.id });
  }
  const rss = rssPosts.filter((p) => !replaced.has(p.postId));
  const slugs = new Set(rss.map((p) => p.slug));
  for (const { post, caseId } of casePosts) {
    if (slugs.has(post.slug)) post.slug = `${post.slug}-${caseId.slice(0, 8)}`;
    slugs.add(post.slug);
  }
  return [...rss, ...casePosts.map((x) => x.post)].sort(
    (a, b) => new Date(b.pubDate).getTime() - new Date(a.pubDate).getTime(),
  );
}
