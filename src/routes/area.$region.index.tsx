import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { blogPostsQueryOptions } from "@/lib/blog-rss.functions";
import { regionBySlug, SERVICE_DEFS } from "@/lib/seo-taxonomy";
import { activeTopics } from "@/lib/topics";
import { QASection } from "@/components/QASection";
import { regionQA, regionSummary } from "@/lib/geo-qa";
import { FieldGrid } from "@/components/FieldCard";
import { CtaBlock, RelatedLinks } from "@/components/RelatedLinks";

const SITE_URL = import.meta.env.VITE_STATIC_SITE === "true" ? "https://happyseolbi.github.io/project-f1c37d59-ea7b-4a1f-84cd-a9fa29271a0e" : "https://happy-seolbi.lovable.app";

export const Route = createFileRoute("/area/$region/")({
  loader: async ({ context, params }) => {
    const region = regionBySlug(params.region);
    if (!region) throw notFound();
    const posts = await context.queryClient.ensureQueryData(blogPostsQueryOptions);
    const index = posts.map((p) => ({ regionSlug: p.regionSlug, serviceSlugs: p.serviceSlugs }));
    const topics = activeTopics(posts, region.slug).map((t) => ({ loc: t.loc.slug, slug: t.topic.slug, name: `${t.loc.name} ${t.topic.name}`, n: t.posts.length }));
    const all = posts.filter((p) => p.regionSlug === region.slug);
    return { topics, index, region, summary: regionSummary(region.name, all), qa: regionQA(region.short, all), posts: all.slice(0, 30) };
  },
  head: ({ params, loaderData }) => {
    const url = `${SITE_URL}/area/${params.region}`;
    if (!loaderData) {
      return { meta: [{ title: "지역 페이지를 찾을 수 없습니다 | 행복한설비" }, { name: "robots", content: "noindex" }] };
    }
    const { region, posts } = loaderData;
    const title = `${region.name} 누수탐지·배관공사·하수구막힘 해결 | 행복한설비`;
    const desc = `${region.name} 누수탐지, 배관공사, 하수구막힘, 변기수리, 고압세척 전문 행복한설비. ${region.desc}. 전화 010-3286-4030.`;
    const image = posts.find((p) => p.image)?.image ?? null;
    return {
      meta: [
        { title },
        ...(posts.length === 0 ? [{ name: "robots", content: "noindex,follow" }] : []),
        { name: "description", content: desc },
        { property: "og:title", content: title },
        { property: "og:description", content: desc },
        { property: "og:type", content: "website" },
        { property: "og:url", content: url },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: title },
        { name: "twitter:description", content: desc },
        ...(image ? [{ property: "og:image", content: image }, { name: "twitter:image", content: image }] : []),
      ],
      links: [{ rel: "canonical", href: url }],
      scripts: [
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "홈", item: `${SITE_URL}/` },
              { "@type": "ListItem", position: 2, name: "서비스 지역", item: `${SITE_URL}/services` },
              { "@type": "ListItem", position: 3, name: region.name, item: url },
            ],
          }),
        },
      ],
    };
  },
  notFoundComponent: () => (
    <div className="max-w-3xl mx-auto px-4 py-20 text-center">
      <h1 className="text-2xl font-bold">지역 페이지를 찾을 수 없습니다</h1>
      <Link to="/" className="mt-6 inline-block text-primary font-semibold">← 홈으로</Link>
    </div>
  ),
  errorComponent: ({ error }) => (
    <div className="max-w-3xl mx-auto px-4 py-20 text-center text-muted-foreground">{(error as Error).message}</div>
  ),
  component: AreaPage,
});

function AreaPage() {
  const { topics, index, region, posts, summary, qa } = Route.useLoaderData();
  return (
    <div className="max-w-6xl mx-auto px-4 py-8 md:py-12">
      <nav aria-label="Breadcrumb" className="text-xs md:text-sm text-muted-foreground flex items-center gap-1 flex-wrap">
        <Link to="/" className="hover:text-primary">홈</Link>
        <ChevronRight className="w-3 h-3" />
        <span className="text-foreground">{region.name}</span>
      </nav>

      <header className="mt-5">
        <h1 className="text-2xl md:text-4xl font-bold break-keep">{region.name} 누수탐지·배관공사 전문 행복한설비</h1>
        <p className="mt-3 text-muted-foreground break-keep">
          {region.desc}. 누수탐지부터 배관공사, 하수구막힘, 변기수리, 고압세척, 맨홀공사까지 한 번에 해결합니다.
        </p>
      </header>

      {summary.length > 0 && (
        <section className="mt-6 rounded-xl border border-border bg-card p-4" aria-label="핵심 요약">
          <h2 className="text-base font-bold">핵심 요약</h2>
          <p className="mt-2 text-sm text-foreground/90 break-keep">{summary.join(" ")}</p>
        </section>
      )}

      <section className="mt-8">
        <h2 className="text-lg font-bold">{region.short} 서비스 바로가기</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {SERVICE_DEFS.filter((s) => posts.some((p) => p.serviceSlugs.includes(s.slug))).map((s) => (
            <Link
              key={s.slug}
              to="/area/$region/$service"
              params={{ region: region.slug, service: s.slug }}
              className="px-3 py-1.5 rounded-lg border border-border bg-card text-sm hover:border-primary hover:text-primary transition"
            >
              {region.short} {s.name}
            </Link>
          ))}
        </div>
      </section>

      {topics.length > 0 && (
        <section className="mt-8">
          <h2 className="text-lg font-bold">{region.short} 주요 시공 사례 모음</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {topics.map((t) => (
              <Link key={`${t.loc}-${t.slug}`} to="/topic/$loc/$topic" params={{ loc: t.loc, topic: t.slug }}
                className="px-3 py-1.5 rounded-lg border border-border bg-card text-sm hover:border-primary hover:text-primary transition">
                {t.name} ({t.n})
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="mt-10">
        <h2 className="text-xl md:text-2xl font-bold">{region.name} 시공현장</h2>
        <FieldGrid posts={posts} empty={`${region.name} 시공 현장이 곧 업데이트됩니다.`} />
      </section>

      <QASection items={qa} note="실제 시공현장 기록에서 집계한 내용만 정리했습니다." />

      <CtaBlock title={`${region.name} 누수·배관 24시간 출동`} />
      <RelatedLinks region={region} posts={index} />
    </div>
  );
}
