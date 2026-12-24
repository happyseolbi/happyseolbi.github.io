import { createServerFn } from "@tanstack/react-start";
import { queryOptions } from "@tanstack/react-query";
import { parseRss, RSS_URL, type BlogPost } from "./blog-rss.parse";
import { fetchCasesOnly, fetchFieldCases, mergeCases, type FieldCase } from "./field-cases";

export type { BlogPost };

// Static build (GitHub Pages): there is no server at runtime, so posts are captured once
// while the pages are prerendered and shipped as blog-posts.json (see vite.config.ts).
const STATIC_SITE = import.meta.env["VITE_STATIC_SITE"] === "true";

async function fetchRss(): Promise<BlogPost[]> {
  const res = await fetch(RSS_URL, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; HappyPlumbingBot/1.0)" },
  });
  if (!res.ok) throw new Error(`RSS fetch failed: ${res.status}`);
  const xml = await res.text();
  return parseRss(xml);
}

type Saved = { cases: FieldCase[]; casesOnly: boolean };

function savedConfig() {
  const url = import.meta.env["VITE_SUPABASE_URL"] as string | undefined;
  const key = import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] as string | undefined;
  return { url, key };
}

/** 공개 상태 시공사례와 노출 설정. 저장소에 닿지 못하면 오류를 낸다 (네이버 글로 대신하지 않는다). */
async function loadSaved(): Promise<Saved> {
  const env = savedConfig();
  const url = process.env["SUPABASE_URL"] ?? env.url;
  const key = process.env["SUPABASE_PUBLISHABLE_KEY"] ?? env.key;
  if (!url || !key) throw new Error("시공사례 저장소 설정을 찾을 수 없습니다.");
  const [cases, casesOnly] = await Promise.all([fetchFieldCases(url, key), fetchCasesOnly(url, key)]);
  return { cases, casesOnly };
}

/**
 * 저장된 공개 사례가 기준이다. "승인된 사례만 표시"가 꺼져 있는 전환 기간에만 RSS 글을 함께 보여 준다.
 * 저장소를 읽지 못하면 RSS 글로 대신하지 않고 오류를 낸다.
 */
async function fetchAllPosts(): Promise<BlogPost[]> {
  const saved = await loadSaved();
  if (saved.casesOnly) return mergeCases([], saved.cases);
  try {
    return mergeCases(await fetchRss(), saved.cases);
  } catch (error) {
    if (saved.cases.length === 0) throw error;
    return mergeCases([], saved.cases);
  }
}

let staticSnapshot: Promise<BlogPost[]> | undefined;

export const getBlogPosts = createServerFn({ method: "GET" }).handler(async (): Promise<BlogPost[]> => {
  if (!STATIC_SITE) return fetchAllPosts();
  // One fetch for the whole prerender pass; an unreachable feed builds a site without posts.
  staticSnapshot ??= fetchAllPosts().catch((error: unknown) => {
    console.warn(`Blog RSS unavailable during static build: ${String(error)}`);
    return [];
  });
  return staticSnapshot;
});

async function loadStaticSnapshot(): Promise<BlogPost[]> {
  const res = await fetch(`${import.meta.env.BASE_URL}blog-posts.json`);
  if (!res.ok) throw new Error(`Blog snapshot fetch failed: ${res.status}`);
  return (await res.json()) as BlogPost[];
}

/**
 * GitHub Pages 방문자 화면: 같은 저장소의 공개 사례를 바로 읽어, 다음 빌드 전에도 새 사례가 보인다.
 * 저장소에 닿지 못하거나 전환 기간(RSS 병행)이면 빌드 때 만든 목록을 쓴다.
 */
async function loadStaticLive(): Promise<BlogPost[]> {
  const { url, key } = savedConfig();
  if (url && key) {
    try {
      const [cases, casesOnly] = await Promise.all([fetchFieldCases(url, key), fetchCasesOnly(url, key)]);
      if (casesOnly) return mergeCases([], cases);
    } catch (error) {
      console.warn(`Saved field cases unavailable, using the build snapshot: ${String(error)}`);
    }
  }
  return loadStaticSnapshot();
}

export const blogPostsQueryOptions = queryOptions<BlogPost[]>({
  queryKey: ["blog-rss"],
  queryFn: () => (STATIC_SITE && typeof window !== "undefined" ? loadStaticLive() : getBlogPosts()),
  staleTime: 1000 * 60 * 10,
});
