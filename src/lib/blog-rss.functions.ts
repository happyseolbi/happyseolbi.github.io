import { createServerFn } from "@tanstack/react-start";
import { queryOptions } from "@tanstack/react-query";
import { parseRss, RSS_URL, type BlogPost } from "./blog-rss.parse";

export type { BlogPost };

export const getBlogPosts = createServerFn({ method: "GET" }).handler(async (): Promise<BlogPost[]> => {
  const res = await fetch(RSS_URL, {
    headers: { "User-Agent": "Mozilla/5.0 (compatible; HappyPlumbingBot/1.0)" },
  });
  if (!res.ok) throw new Error(`RSS fetch failed: ${res.status}`);
  const xml = await res.text();
  return parseRss(xml);
});

export const blogPostsQueryOptions = queryOptions<BlogPost[]>({
  queryKey: ["blog-rss"],
  queryFn: () => getBlogPosts(),
  staleTime: 1000 * 60 * 10,
});
