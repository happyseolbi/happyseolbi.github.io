import { createServerFn } from "@tanstack/react-start";
import { queryOptions } from "@tanstack/react-query";
import { parseRss, RSS_URL, type BlogPost } from "./blog-rss.parse";
import { fetchFieldCases, mergeCases, type FieldCase } from "./field-cases";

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

/** 관리자가 저장한 시공사례. 저장소에 닿지 못해도 RSS 글은 그대로 보여준다. */
async function loadCases(): Promise<FieldCase[]> {
  const url = process.env["SUPABASE_URL"] ?? (import.meta.env["VITE_SUPABASE_URL"] as string | undefined);
  const key =
    process.env["SUPABASE_PUBLISHABLE_KEY"] ?? (import.meta.env["VITE_SUPABASE_PUBLISHABLE_KEY"] as string | undefined);
  if (!url || !key) return [];
  try {
    return await fetchFieldCases(url, key);
  } catch (error) {
    console.warn(`Saved field cases unavailable: ${String(error)}`);
    return [];
  }
}

/** RSS 글 + 저장된 시공사례. RSS만 실패하면 저장된 사례만으로 목록을 만든다. */
async function fetchAllPosts(): Promise<BlogPost[]> {
  const [rss, cases] = await Promise.all([
    fetchRss().then(
      (posts) => ({ posts, error: null }),
      (error: unknown) => ({ posts: null, error }),
    ),
    loadCases(),
  ]);
  if (rss.posts === null) {
    if (cases.length === 0) throw rss.error;
    return mergeCases([], cases);
  }
  return mergeCases(rss.posts, cases);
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
