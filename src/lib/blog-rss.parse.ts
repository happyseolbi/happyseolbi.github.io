import {
  buildTags,
  findDong,
  findFirst,
  findRegion,
  findServices,
  findSymptom,
  findAll,
  BUILDING_TYPES,
  PIPE_TYPES,
  PIPE_DETAILS,
  METHODS,
  WORK_PARTS,
  INDUSTRIAL_PARKS,
} from "./seo-taxonomy";

export type BlogPost = {
  id: string;
  postId: string;
  slug: string;
  title: string;
  link: string;
  pubDate: string;
  pubDateLabel: string;
  image: string | null;
  images: string[];
  excerpt: string;
  summary: string;
  /** 지역 표기 (예: 안산) */
  region: string | null;
  /** 지역 슬러그 (예: ansan) */
  regionSlug: string | null;
  /** 동/읍/면 */
  dong: string | null;
  /** 대표 작업종류 */
  workType: string | null;
  /** 서비스 슬러그 목록 */
  serviceSlugs: string[];
  /** 서비스 이름 목록 */
  serviceNames: string[];
  /** 증상 */
  symptom: string | null;
  /** 건물 유형 */
  buildingType: string | null;
  /** 배관 종류 */
  pipeType: string | null;
  /** 본문에서 확인된 배관 종류·부속 전체 */
  pipes: string[];
  /** 본문에서 확인된 공법·장비 */
  methods: string[];
  /** 본문에서 확인된 작업 부위 */
  parts: string[];
  /** 본문에서 확인된 산업단지 */
  parks: string[];
  /** 연관 검색 키워드 */
  tags: string[];
  /** SEO title */
  seoTitle: string;
  /** SEO description */
  seoDescription: string;
};

export const RSS_URL = "https://rss.blog.naver.com/stind1212.xml";

function decodeEntities(s: string): string {
  return s
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&");
}

function pick(block: string, tag: string): string {
  const cdata = new RegExp(`<${tag}[^>]*><!\\[CDATA\\[([\\s\\S]*?)\\]\\]></${tag}>`, "i");
  const plain = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)</${tag}>`, "i");
  const m = block.match(cdata) || block.match(plain);
  return m ? m[1].trim() : "";
}

function formatDate(d: string): string {
  const date = new Date(d);
  if (isNaN(date.getTime())) return "";
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${y}.${m}.${day}`;
}

function extractPostId(link: string): string {
  const m = link.match(/\/(\d{6,})(?:[/?#]|$)/);
  return m ? m[1] : "";
}

function toSlug(title: string): string {
  return title
    .normalize("NFC")
    .replace(/[\[\]()<>|,.!?"'“”‘’·:;/\\@#*+=~`^&%$]/g, " ")
    .replace(/\s+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
}

function clamp(s: string, n: number): string {
  return s.length > n ? `${s.slice(0, n).trim()}...` : s;
}

export function parseRss(xml: string): BlogPost[] {
  const items: BlogPost[] = [];
  const itemRe = /<item\b[\s\S]*?<\/item>/gi;
  const blocks = xml.match(itemRe) || [];
  const slugCount = new Map<string, number>();

  const seenIds = new Set<string>();
  for (const block of blocks) {
    const title = decodeEntities(pick(block, "title"));
    const link = decodeEntities(pick(block, "link"));
    const pubDate = pick(block, "pubDate");
    // 동일 글 중복 수집 방지 (글 번호 또는 링크 기준)
    const dedupeKey = extractPostId(link) || link || `${title}-${pubDate}`;
    if (seenIds.has(dedupeKey)) continue;
    seenIds.add(dedupeKey);
    const description = decodeEntities(pick(block, "description"));

    const images: string[] = [];
    const imgRe = /<img[^>]+src=["']([^"']+)["']/gi;
    let m: RegExpExecArray | null;
    while ((m = imgRe.exec(description)) !== null) {
      if (!images.includes(m[1])) images.push(m[1]);
    }
    if (images.length === 0) {
      const enc = block.match(/<enclosure[^>]+url=["']([^"']+)["']/i);
      if (enc) images.push(enc[1]);
      const media = block.match(/<media:(?:thumbnail|content)[^>]+url=["']([^"']+)["']/i);
      if (media && !images.includes(media[1])) images.push(media[1]);
    }
    const image = images[0] ?? null;

    const stripped = description.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
    const excerpt = stripped.slice(0, 120);
    const summary = stripped.slice(0, 400);

    // ── 검색 의도 기반 자동 분석 ──
    // 제목 + 전체 본문 기준 분석 (지역은 제목 우선)
    const text = `${title} ${stripped}`;
    const regionDef = findRegion(title) ?? findRegion(stripped);
    const dong = findDong(text, regionDef);
    const services = findServices(text);
    const symptom = findSymptom(text);
    const buildingType = findFirst(text, BUILDING_TYPES);
    const pipeType = findFirst(text, PIPE_TYPES);
    const pipes = findAll(text, [...PIPE_TYPES, ...PIPE_DETAILS], 8);
    const methods = findAll(text, METHODS);
    const parts = findAll(text, WORK_PARTS);
    const parks = findAll(text, INDUSTRIAL_PARKS);
    const tags = buildTags({ region: regionDef, dong, services, symptom, buildingType, pipeType });
    for (const k of [...methods.slice(0, 2), ...pipes.slice(0, 2)]) {
      if (tags.length < 14 && !tags.includes(k)) tags.push(k);
    }

    const regionLabel = regionDef?.short ?? null;
    const workType = services[0]?.name ?? null;

    const head = [regionLabel ?? "", dong ?? "", workType ?? ""].filter(Boolean).join(" ");
    const detail = symptom
      ? `${buildingType ? `${buildingType} ` : ""}${symptom} 해결`
      : `${clamp(title, 24)} 해결`;
    const seoTitleParts = [head || clamp(title, 30), detail, "행복한설비"];
    const seoTitle = seoTitleParts.join(" | ");
    const seoDescription = clamp(
      `${regionLabel ?? "안산·시흥·화성"}${dong ? ` ${dong}` : ""} ${workType ?? "누수탐지·배관공사"} 시공 사례. ${
        symptom ? `${symptom} 문제를 해결했습니다. ` : ""
      }${summary}`,
      150,
    );

    const postId = extractPostId(link);
    const baseSlug = toSlug(title) || postId || "post";
    const n = (slugCount.get(baseSlug) ?? 0) + 1;
    slugCount.set(baseSlug, n);
    const slug = n === 1 ? baseSlug : `${baseSlug}-${postId || n}`;

    items.push({
      id: link || `${title}-${pubDate}`,
      postId,
      slug,
      title: title || "(제목 없음)",
      link,
      pubDate,
      pubDateLabel: formatDate(pubDate),
      image,
      images,
      excerpt,
      summary,
      region: regionLabel,
      regionSlug: regionDef?.slug ?? null,
      dong,
      workType,
      serviceSlugs: services.map((s) => s.slug),
      serviceNames: services.map((s) => s.name),
      symptom,
      buildingType,
      pipeType,
      pipes,
      methods,
      parts,
      parks,
      tags,
      seoTitle,
      seoDescription,
    });
  }

  items.sort((a, b) => new Date(b.pubDate).getTime() - new Date(a.pubDate).getTime());
  return items;
}
