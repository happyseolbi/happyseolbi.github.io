import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { blogPostsQueryOptions } from "@/lib/blog-rss.functions";
import { regionBySlug, serviceBySlug, WATER_THAWING_SLUG } from "@/lib/seo-taxonomy";
import { FieldGrid } from "@/components/FieldCard";
import { CtaBlock, RelatedLinks } from "@/components/RelatedLinks";

const SITE_URL = "https://ansan-hwaseong-leak-fixers.lovable.app";

export const Route = createFileRoute("/area/$region/$service")({
  loader: async ({ context, params }) => {
    const region = regionBySlug(params.region);
    const service = serviceBySlug(params.service);
    if (!region || !service) throw notFound();
    const posts = await context.queryClient.ensureQueryData(blogPostsQueryOptions);
    const index = posts.map((p) => ({ regionSlug: p.regionSlug, serviceSlugs: p.serviceSlugs }));
    const matched = posts.filter((p) => p.regionSlug === region.slug && p.serviceSlugs.includes(service.slug));
    const fallback = posts.filter((p) => p.regionSlug === region.slug && !matched.includes(p)).slice(0, 6);
    return { index, region, service, posts: matched.slice(0, 30), fallback };
  },
  head: ({ params, loaderData }) => {
    const url = `${SITE_URL}/area/${params.region}/${params.service}`;
    if (!loaderData) {
      return { meta: [{ title: "페이지를 찾을 수 없습니다 | 행복한설비" }, { name: "robots", content: "noindex" }] };
    }
    const { region, service, posts } = loaderData;
    const title = `${region.short} ${service.name} | 빠른 출동 해결 | 행복한설비`;
    const desc = `${region.name} ${service.name} 전문 행복한설비. ${service.desc} 반월공단·시화공단 포함 24시간 출동, 전화 010-3286-4030.`;
    const image = posts.find((p) => p.image)?.image ?? null;
    return {
      meta: [
        { title },
        ...(posts.length === 0 || (service.slug === WATER_THAWING_SLUG && posts.length < 3) ? [{ name: "robots", content: "noindex,follow" }] : []),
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
            serviceType: `${region.short} ${service.name}`,
            description: desc,
            areaServed: { "@type": "City", name: region.name },
            provider: {
              "@type": "Plumber",
              name: "행복한설비",
              telephone: "+82-10-3286-4030",
              url: SITE_URL,
            },
          }),
        },
        {
          type: "application/ld+json",
          children: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "BreadcrumbList",
            itemListElement: [
              { "@type": "ListItem", position: 1, name: "홈", item: `${SITE_URL}/` },
              { "@type": "ListItem", position: 2, name: region.name, item: `${SITE_URL}/area/${region.slug}` },
              { "@type": "ListItem", position: 3, name: `${region.short} ${service.name}`, item: url },
            ],
          }),
        },
      ],
    };
  },
  notFoundComponent: () => (
    <div className="max-w-3xl mx-auto px-4 py-20 text-center">
      <h1 className="text-2xl font-bold">페이지를 찾을 수 없습니다</h1>
      <Link to="/" className="mt-6 inline-block text-primary font-semibold">← 홈으로</Link>
    </div>
  ),
  errorComponent: ({ error }) => (
    <div className="max-w-3xl mx-auto px-4 py-20 text-center text-muted-foreground">{(error as Error).message}</div>
  ),
  component: AreaServicePage,
});

function AreaServicePage() {
  const { index, region, service, posts, fallback } = Route.useLoaderData();
  return (
    <div className="max-w-6xl mx-auto px-4 py-8 md:py-12">
      <nav aria-label="Breadcrumb" className="text-xs md:text-sm text-muted-foreground flex items-center gap-1 flex-wrap">
        <Link to="/" className="hover:text-primary">홈</Link>
        <ChevronRight className="w-3 h-3" />
        <Link to="/area/$region" params={{ region: region.slug }} className="hover:text-primary">{region.name}</Link>
        <ChevronRight className="w-3 h-3" />
        <span className="text-foreground">{service.name}</span>
      </nav>

      <header className="mt-5">
        <h1 className="text-2xl md:text-4xl font-bold break-keep">{region.short} {service.name} 전문 | 행복한설비</h1>
        <p className="mt-3 text-muted-foreground break-keep">{service.desc}</p>
        <p className="mt-1 text-muted-foreground break-keep">
          {region.desc} · 전화 010-3286-4030 · 연중무휴 24시간 상담
        </p>
      </header>

      <section className="mt-10">
        <h2 className="text-xl md:text-2xl font-bold">{region.short} {service.name} 시공현장</h2>
        <FieldGrid posts={posts} originalLinks={service.slug === WATER_THAWING_SLUG} empty={`${region.short} ${service.name} 관련 공개 시공 기록이 아직 없습니다. 전화로 작업 가능 여부를 문의해 주세요.`} />
      </section>

      {service.slug !== WATER_THAWING_SLUG && posts.length === 0 && fallback.length > 0 && (
        <section className="mt-10">
          <h2 className="text-lg font-bold">{region.name}의 다른 시공현장</h2>
          <FieldGrid posts={fallback} />
        </section>
      )}

      <CtaBlock title={`${region.short} ${service.name} 즉시 상담`} />
      <RelatedLinks region={region} service={service} posts={index} />
    </div>
  );
}
