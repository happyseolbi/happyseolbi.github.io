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

/** 공개 상태 시공사례와 노출 설정. 저장소에 닿지 못하면 RSS 글을 그대로 보여준다. */
async function loadSaved(): Promise<Saved> {
  const url = process.env["SUPABASE_URL"] ?? (import.meta.env["VITE_SUPABASE_URL"] as string | undefined);
  const key =
    process.env["SUPABASE_PUBLISHABLE_KEY"] ?? (import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] as string | undefined);
  if (!url || !key) return { cases: [], casesOnly: false };
  try {
    const [cases, casesOnly] = await Promise.all([fetchFieldCases(url, key), fetchCasesOnly(url, key)]);
    return { cases, casesOnly };
  } catch (error) {
    console.warn(`Saved field cases unavailable: ${String(error)}`);
    return { cases: [], casesOnly: false };
  }
}

/**
 * "승인된 사례만 표시"가 켜져 있으면 공개 상태 사례만, 꺼져 있으면 RSS 글 + 공개 상태 사례.
 * RSS만 실패하면 저장된 사례만으로 목록을 만든다.
 */
async function fetchAllPosts(): Promise<BlogPost[]> {
  const [rss, saved] = await Promise.all([
    fetchRss().then(
      (posts) => ({ posts, error: null }),
      (error: unknown) => ({ posts: null, error }),
    ),
    loadSaved(),
  ]);
  if (saved.casesOnly) return mergeCases([], saved.cases);
  if (rss.posts === null) {
    if (saved.cases.length === 0) throw rss.error;
    return mergeCases([], saved.cases);
  }
  return mergeCases(rss.posts, saved.cases);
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

export const blogPostsQueryOptions = queryOptions<BlogPost[]>({
  queryKey: ["blog-rss"],
  queryFn: () => (STATIC_SITE && typeof window !== "undefined" ? loadStaticSnapshot() : getBlogPosts()),
  staleTime: STATIC_SITE ? Infinity : 1000 * 60 * 10,
});
