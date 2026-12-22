import { createServerFn } from "@tanstack/react-start";
import { queryOptions } from "@tanstack/react-query";
import { parseRss, RSS_URL, type BlogPost } from "./blog-rss.parse";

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

let staticSnapshot: Promise<BlogPost[]> | undefined;

export const getBlogPosts = createServerFn({ method: "GET" }).handler(async (): Promise<BlogPost[]> => {
  if (!STATIC_SITE) return fetchRss();
  // One fetch for the whole prerender pass; an unreachable feed builds a site without posts.
  staticSnapshot ??= fetchRss().catch((error: unknown) => {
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
