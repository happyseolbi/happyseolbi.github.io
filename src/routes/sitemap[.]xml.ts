import { createFileRoute } from "@tanstack/react-router";
import type {} from "@tanstack/react-start";
import { getBlogPosts } from "@/lib/blog-rss.functions";
import { REGION_DEFS, SERVICE_DEFS } from "@/lib/seo-taxonomy";
import { activeTopics } from "@/lib/topics";

const BASE_URL = "https://ansan-hwaseong-leak-fixers.lovable.app";

interface SitemapEntry {
  path: string;
  lastmod?: string;
  changefreq?: "always" | "hourly" | "daily" | "weekly" | "monthly" | "yearly" | "never";
  priority?: string;
}

export const Route = createFileRoute("/sitemap.xml")({
  server: {
    handlers: {
      GET: async () => {
        const entries: SitemapEntry[] = [
          { path: "/", changefreq: "daily", priority: "1.0" },
          { path: "/blog", changefreq: "daily", priority: "0.9" },
          { path: "/services", changefreq: "weekly", priority: "0.8" },
          { path: "/contact", changefreq: "monthly", priority: "0.6" },
        ];

        try {
          const posts = await getBlogPosts();
          const svc = new Set<string>();
          const reg = new Set<string>();
          const combo = new Set<string>();
          for (const p of posts) {
            for (const sl of p.serviceSlugs) {
              svc.add(sl);
              if (p.regionSlug) combo.add(`${p.regionSlug}/${sl}`);
            }
            if (p.regionSlug) reg.add(p.regionSlug);
          }
          // 실제 시공현장이 있는 서비스·지역·조합만 등록 (빈 페이지 제외)
          for (const s of SERVICE_DEFS) if (svc.has(s.slug)) entries.push({ path: `/service/${s.slug}`, changefreq: "weekly", priority: "0.8" });
          for (const r of REGION_DEFS) {
            if (reg.has(r.slug)) entries.push({ path: `/area/${r.slug}`, changefreq: "weekly", priority: "0.9" });
            for (const s of SERVICE_DEFS) {
              if (combo.has(`${r.slug}/${s.slug}`)) entries.push({ path: `/area/${r.slug}/${s.slug}`, changefreq: "weekly", priority: "0.7" });
            }
          }
          // 기준 이상 쌓인 지역+세부키워드 조합만 등록
          for (const t of activeTopics(posts)) {
            entries.push({ path: `/topic/${t.loc.slug}/${encodeURI(t.topic.slug)}`, changefreq: "weekly", priority: "0.7" });
          }
          for (const p of posts) {
            entries.push({
              path: `/field/${encodeURI(p.slug)}`,
              lastmod: p.pubDate ? new Date(p.pubDate).toISOString() : undefined,
              changefreq: "monthly",
              priority: "0.7",
            });
          }
        } catch {
          // RSS unavailable — ship static entries only
        }

        const urls = entries.map((e) =>
          [
            `  <url>`,
            `    <loc>${BASE_URL}${e.path}</loc>`,
            e.lastmod ? `    <lastmod>${e.lastmod}</lastmod>` : null,
            e.changefreq ? `    <changefreq>${e.changefreq}</changefreq>` : null,
            e.priority ? `    <priority>${e.priority}</priority>` : null,
            `  </url>`,
          ]
            .filter(Boolean)
            .join("\n"),
        );

        const xml = [
          `<?xml version="1.0" encoding="UTF-8"?>`,
          `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">`,
          ...urls,
          `</urlset>`,
        ].join("\n");

        return new Response(xml, {
          headers: {
            "Content-Type": "application/xml",
            "Cache-Control": "public, max-age=1800",
          },
        });
      },
    },
  },
});
