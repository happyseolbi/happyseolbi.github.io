import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { blogPostsQueryOptions } from "@/lib/blog-rss.functions";
import { REGION_DEFS, serviceBySlug } from "@/lib/seo-taxonomy";
import { QASection } from "@/components/QASection";
import { serviceQA, serviceSummary } from "@/lib/geo-qa";
import { FieldGrid } from "@/components/FieldCard";
import { CtaBlock, RelatedLinks } from "@/components/RelatedLinks";
import { activeTopics } from "@/lib/topics";

const SITE_URL = import.meta.env.VITE_STATIC_SITE === "true" ? "https://happyseolbi.github.io/project-f1c37d59-ea7b-4a1f-84cd-a9fa29271a0e" : "https://happy-seolbi.lovable.app";

export const Route = createFileRoute("/service/$service")({
  loader: async ({ context, params }) => {
    const service = serviceBySlug(params.service);
    if (!service) throw notFound();
    const posts = await context.queryClient.ensureQueryData(blogPostsQueryOptions);
    const index = posts.map((p) => ({ regionSlug: p.regionSlug, serviceSlugs: p.serviceSlugs }));
    const topics = activeTopics(posts)
      .filter((t) => t.posts.some((p) => p.serviceSlugs.includes(service.slug)))
      .slice(0, 20)
      .map((t) => ({ loc: t.loc.slug, slug: t.topic.slug, name: `${t.loc.name} ${t.topic.name}`, n: t.posts.length }));
    const all = posts.filter((p) => p.serviceSlugs.includes(service.slug));
    return { topics, index, service, summary: serviceSummary(service.name, all), qa: serviceQA(service.name, all), posts: all.slice(0, 30) };
  },
  head: ({ params, loaderData }) => {
    const url = `${SITE_URL}/service/${params.service}`;
    if (!loaderData) {
      return { meta: [{ title: "서비스를 찾을 수 없습니다 | 행복한설비" }, { name: "robots", content: "noindex" }] };
    }
    const { service, posts } = loaderData;
    const title = `안산·시흥·화성 ${service.name} 해결 | 행복한설비`;
    const desc = `안산·시흥·화성 ${service.name} 전문 행복한설비. ${service.desc} 반월공단·시화공단 포함 빠른 출동, 전화 010-3286-4030.`;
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
            "@type": "Service",
            serviceType: service.name,
            description: desc,
            areaServed: REGION_DEFS.map((r) => ({ "@type": "City", name: r.name })),
            provider: { "@type": "Plumber", name: "행복한설비", telephone: "+82-10-3286-4030", url: SITE_URL },
          }),
        },
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "홈", item: `${SITE_URL}/` },
              { "@type": "ListItem", position: 2, name: "서비스", item: `${SITE_URL}/services` },
              { "@type": "ListItem", position: 3, name: service.name, item: url },
            ],
          }),
        },
      ],
    };
  },
  notFoundComponent: () => (
    <div className="max-w-3xl mx-auto px-4 py-20 text-center">
      <h1 className="text-2xl font-bold">서비스를 찾을 수 없습니다</h1>
      <Link to="/services" className="mt-6 inline-block text-primary font-semibold">← 서비스 목록</Link>
    </div>
  ),
  errorComponent: ({ error }) => (
    <div className="max-w-3xl mx-auto px-4 py-20 text-center text-muted-foreground">{(error as Error).message}</div>
  ),
  component: ServicePage,
});

function ServicePage() {
  const { topics, index, service, posts, summary, qa } = Route.useLoaderData();
  return (
    <div className="max-w-6xl mx-auto px-4 py-8 md:py-12">
      <nav aria-label="Breadcrumb" className="text-xs md:text-sm text-muted-foreground flex items-center gap-1 flex-wrap">
        <Link to="/" className="hover:text-primary">홈</Link>
        <ChevronRight className="w-3 h-3" />
        <Link to="/services" className="hover:text-primary">서비스</Link>
        <ChevronRight className="w-3 h-3" />
        <span className="text-foreground">{service.name}</span>
      </nav>

      <header className="mt-5">
        <h1 className="text-2xl md:text-4xl font-bold break-keep">{service.name} 전문 | 행복한설비</h1>
        <p className="mt-3 text-muted-foreground break-keep">{service.desc}</p>
      </header>

      {summary.length > 0 && (
        <section className="mt-6 rounded-xl border border-border bg-card p-4" aria-label="핵심 요약">
          <h2 className="text-base font-bold">핵심 요약</h2>
          <p className="mt-2 text-sm text-foreground/90 break-keep">{summary.join(" ")}</p>
        </section>
      )}

      <section className="mt-8">
        <h2 className="text-lg font-bold">지역별 {service.name}</h2>
        <div className="mt-3 flex flex-wrap gap-2">
          {REGION_DEFS.map((r) => (
            <Link
              key={r.slug}
              to="/area/$region/$service"
              params={{ region: r.slug, service: service.slug }}
              className="px-3 py-1.5 rounded-lg border border-border bg-card text-sm hover:border-primary hover:text-primary transition"
            >
              {r.short} {service.name}
            </Link>
          ))}
        </div>
      </section>

      {topics.length > 0 && (
        <section className="mt-8">
          <h2 className="text-lg font-bold">{service.name} 관련 시공 사례 모음</h2>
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
        <h2 className="text-xl md:text-2xl font-bold">{service.name} 시공현장</h2>
        <FieldGrid posts={posts} empty={`${service.name} 시공 사례가 곧 업데이트됩니다.`} />
      </section>

      <QASection items={qa} note="실제 시공현장 기록에서 집계한 내용만 정리했습니다." />

      <CtaBlock title={`${service.name} 즉시 상담`} />
      <RelatedLinks service={service} posts={index} />
    </div>
  );
}
