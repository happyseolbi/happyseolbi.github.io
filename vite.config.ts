// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - tanstackStart, viteReact, tailwindcss, tsConfigPaths, cloudflare (build-only),
//     componentTagger (dev-only), VITE_* env injection, @ path alias, React/TanStack dedupe,
//     error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... } }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import type { Plugin } from "vite";
import { parseRss, RSS_URL, type BlogPost } from "./src/lib/blog-rss.parse";
import { REGION_DEFS, SERVICE_DEFS } from "./src/lib/seo-taxonomy";
import { activeTopics } from "./src/lib/topics";

// GitHub Pages build: `GITHUB_PAGES=true bun run build` produces a fully static site in
// dist/client, served from the project subpath below. Without the flag, the normal Lovable
// build (server-rendered) is unchanged.
const GITHUB_PAGES = process.env["GITHUB_PAGES"] === "true";
const GITHUB_PAGES_BASE = "/project-f1c37d59-ea7b-4a1f-84cd-a9fa29271a0e/";

/** Blog posts at build time; an empty list when the Naver RSS feed cannot be reached. */
async function loadBlogSnapshot(): Promise<BlogPost[]> {
  try {
    const res = await fetch(RSS_URL, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; HappyPlumbingBot/1.0)" },
    });
    if (!res.ok) throw new Error(`RSS fetch failed: ${res.status}`);
    return parseRss(await res.text());
  } catch (error) {
    console.warn(`[github-pages] Blog RSS unavailable, building without posts: ${String(error)}`);
    return [];
  }
}

/** Every URL the static site serves — same rules as src/routes/sitemap[.]xml.ts. */
function staticPaths(posts: BlogPost[]): string[] {
  const paths = ["/", "/blog", "/services", "/contact", "/admin/stats"];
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
  for (const s of SERVICE_DEFS) if (svc.has(s.slug)) paths.push(`/service/${s.slug}`);
  for (const r of REGION_DEFS) {
    if (reg.has(r.slug)) paths.push(`/area/${r.slug}`);
    for (const s of SERVICE_DEFS) if (combo.has(`${r.slug}/${s.slug}`)) paths.push(`/area/${r.slug}/${s.slug}`);
  }
  for (const t of activeTopics(posts)) paths.push(`/topic/${t.loc.slug}/${t.topic.slug}`);
  for (const p of posts) paths.push(`/field/${p.slug}`);
  return paths;
}

/** Ships the build-time posts as blog-posts.json; the static site has no server to ask. */
function blogSnapshotPlugin(posts: BlogPost[]): Plugin {
  return {
    name: "github-pages:blog-snapshot",
    apply: "build",
    generateBundle() {
      if (this.environment.name !== "client") return;
      this.emitFile({ type: "asset", fileName: "blog-posts.json", source: JSON.stringify(posts) });
      const urls = staticPaths(posts).filter((path) => !path.startsWith("/admin"));
      const latestDate = posts.map((post) => new Date(post.pubDate)).filter((date) => !Number.isNaN(date.getTime())).sort((a, b) => b.getTime() - a.getTime())[0];
      const lastmod = latestDate?.toISOString().slice(0, 10) ?? new Date().toISOString().slice(0, 10);
      const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((path) => `  <url><loc>https://happyseolbi.github.io/project-f1c37d59-ea7b-4a1f-84cd-a9fa29271a0e${path === "/" ? "/" : path}</loc><lastmod>${lastmod}</lastmod></url>`).join("\\n")}
</urlset>`;
      this.emitFile({ type: "asset", fileName: "sitemap.xml", source: sitemap });
      // GitHub Pages must not run Jekyll over the output (it drops files starting with "_").
      this.emitFile({ type: "asset", fileName: ".nojekyll", source: "" });
    },
  };
}

async function githubPagesConfig() {
  const posts = await loadBlogSnapshot();
  return {
    nitro: false as const,
    plugins: [blogSnapshotPlugin(posts)],
    vite: {
      base: GITHUB_PAGES_BASE,
      define: { "import.meta.env.VITE_STATIC_SITE": JSON.stringify("true") },
    },
    tanstackStart: {
      server: { entry: "server" },
      pages: staticPaths(posts).map((path) => ({ path })),
      prerender: { enabled: true, autoStaticPathsDiscovery: false, crawlLinks: false, failOnError: true },
      // App shell written as 404.html: GitHub Pages serves it for URLs without a prerendered
      // page (e.g. a post published after the last build) and the app renders them in the browser.
      // The mask path carries a query so it is not skipped as a duplicate of the "/" page.
      spa: { enabled: true, maskPath: "/?shell", prerender: { outputPath: "/404" } },
    },
  };
}

// Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
// @cloudflare/vite-plugin builds from this — wrangler.jsonc main alone is insufficient.
export default defineConfig(
  GITHUB_PAGES
    ? await githubPagesConfig()
    : {
        tanstackStart: {
          server: { entry: "server" },
        },
      },
);
