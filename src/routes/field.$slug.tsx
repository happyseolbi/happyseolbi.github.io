import { NAVER_BLOG_URL } from "@/lib/links";
import { createFileRoute, Link, notFound, useRouter } from "@tanstack/react-router";
import { Calendar, MapPin, Wrench, ExternalLink, ChevronRight, ImageIcon, AlertCircle } from "lucide-react";
import { blogPostsQueryOptions, type BlogPost } from "@/lib/blog-rss.functions";
import { regionBySlug, serviceBySlug } from "@/lib/seo-taxonomy";
import { FieldCard } from "@/components/FieldCard";
import { CtaBlock, RelatedLinks } from "@/components/RelatedLinks";
import { QASection } from "@/components/QASection";
import { fieldQA } from "@/lib/geo-qa";

const SITE_URL = import.meta.env.VITE_STATIC_SITE === "true" ? "https://happyseolbi.github.io/project-f1c37d59-ea7b-4a1f-84cd-a9fa29271a0e" : "https://happy-seolbi.lovable.app";

export const Route = createFileRoute("/field/$slug")({
  loader: async ({ context, params }) => {
    const posts = await context.queryClient.ensureQueryData(blogPostsQueryOptions);
    const index = posts.map((p) => ({ regionSlug: p.regionSlug, serviceSlugs: p.serviceSlugs }));
    const post = posts.find((p) => p.slug === params.slug);
    if (!post) throw notFound();
    // 태그·지역·서비스 겹침 점수로 관련 시공현장 자동 연결
    const related = posts
      .filter((p) => p.slug !== post.slug)
      .map((p) => {
        let score = 0;
        if (p.regionSlug && p.regionSlug === post.regionSlug) score += 2;
        if (p.dong && p.dong === post.dong) score += 2;
        score += p.serviceSlugs.filter((s) => post.serviceSlugs.includes(s)).length * 2;
        score += p.tags.filter((t) => post.tags.includes(t)).length;
        if (p.buildingType && p.buildingType === post.buildingType) score += 1;
        return { p, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, 3)
      .map((x) => x.p);
    return { index, post, related };
  },
  head: ({ params, loaderData }) => {
    const url = `${SITE_URL}/field/${encodeURIComponent(params.slug)}`;
    if (!loaderData) {
      return {
        meta: [
          { title: "시공현장을 찾을 수 없습니다 | 행복한설비" },
          { name: "robots", content: "noindex" },
        ],
      };
    }
    const { post } = loaderData;
    const title = post.seoTitle;
    const desc = post.seoDescription;
    const meta: Array<Record<string, string>> = [
      { title },
      { name: "description", content: desc },
      { name: "keywords", content: post.tags.join(", ") },
      { property: "og:title", content: title },
      { property: "og:description", content: desc },
      { property: "og:type", content: "article" },
      { property: "og:url", content: url },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: title },
      { name: "twitter:description", content: desc },
    ];
    if (post.image) {
      meta.push({ property: "og:image", content: post.image });
      meta.push({ name: "twitter:image", content: post.image });
    }

    const articleLd = {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: post.title,
      description: desc,
      image: post.images.length ? post.images : undefined,
      datePublished: post.pubDate,
      dateModified: post.pubDate,
      mainEntityOfPage: url,
      keywords: post.tags.join(", "),
      author: { "@type": "Organization", name: "행복한설비" },
      publisher: {
        "@type": "Organization",
        name: "행복한설비",
        url: SITE_URL,
      },
      articleSection: post.workType ?? "시공사례",
      about: post.region ?? undefined,
      locationCreated: post.region
        ? { "@type": "Place", name: `${post.region}${post.dong ? ` ${post.dong}` : ""}` }
        : undefined,
    };

    const breadcrumbLd = {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "홈", item: `${SITE_URL}/` },
        { "@type": "ListItem", position: 2, name: "시공현장", item: `${SITE_URL}/blog` },
        { "@type": "ListItem", position: 3, name: post.title, item: url },
      ],
    };

    return {
      meta,
      links: [{ rel: "canonical", href: url }],
      scripts: [
        { type: "application/ld+json", children: JSON.stringify(articleLd) },
        { type: "application/ld+json", children: JSON.stringify(breadcrumbLd) },
      ],
    };
  },
  errorComponent: ({ error }) => (
    <div className="max-w-3xl mx-auto px-4 py-20 text-center">
      <h1 className="text-2xl font-bold">시공현장을 불러올 수 없습니다</h1>
      <p className="mt-2 text-sm text-muted-foreground">{(error as Error).message}</p>
      <a href={NAVER_BLOG_URL} target="_blank" rel="noopener noreferrer" className="mt-6 inline-block text-primary font-semibold">← 시공현장 목록으로</a>
    </div>
  ),
  notFoundComponent: () => (
    <div className="max-w-3xl mx-auto px-4 py-20 text-center">
      <h1 className="text-2xl font-bold">해당 시공현장을 찾을 수 없습니다</h1>
      <a href={NAVER_BLOG_URL} target="_blank" rel="noopener noreferrer" className="mt-6 inline-block text-primary font-semibold">← 시공현장 목록으로</a>
    </div>
  ),
  component: FieldDetail,
});

function FieldDetail() {
  const { post, related, index } = Route.useLoaderData() as { post: BlogPost; related: BlogPost[]; index: { regionSlug: string | null; serviceSlugs: string[] }[] };
  const router = useRouter();
  const region = post.regionSlug ? regionBySlug(post.regionSlug) ?? null : null;
  const service = post.serviceSlugs[0] ? serviceBySlug(post.serviceSlugs[0]) ?? null : null;

  return (
    <article className="max-w-4xl mx-auto px-4 py-8 md:py-12">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="text-xs md:text-sm text-muted-foreground flex items-center gap-1 flex-wrap">
        <Link to="/" className="hover:text-primary">홈</Link>
        <ChevronRight className="w-3 h-3" />
        <a href={NAVER_BLOG_URL} target="_blank" rel="noopener noreferrer" className="hover:text-primary">시공현장</a>
        <ChevronRight className="w-3 h-3" />
        <span className="text-foreground line-clamp-1">{post.title}</span>
      </nav>

      {/* Header */}
      <header className="mt-5">
        <div className="flex flex-wrap gap-2">
          {region && (
            <Link
              to="/area/$region"
              params={{ region: region.slug }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold"
            >
              <MapPin className="w-3 h-3" /> {post.dong ?? region.name}
            </Link>
          )}
          {service && (
            <Link
              to="/service/$service"
              params={{ service: service.slug }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-secondary text-secondary-foreground text-xs font-semibold"
            >
              <Wrench className="w-3 h-3" /> {service.name}
            </Link>
          )}
          {post.buildingType && (
            <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-muted text-xs font-semibold">
              {post.buildingType}
            </span>
          )}
          {post.pipeType && (
            <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-muted text-xs font-semibold">
              {post.pipeType}
            </span>
          )}
        </div>
        <h1 className="mt-3 text-2xl md:text-4xl font-bold leading-tight break-keep">{post.title}</h1>
        <div className="mt-3 flex items-center gap-1 text-sm text-muted-foreground">
          <Calendar className="w-4 h-4" /> {post.pubDateLabel}
        </div>
      </header>

      {/* Hero image */}
      <div className="mt-6 aspect-[16/10] rounded-2xl overflow-hidden bg-muted flex items-center justify-center border border-border">
        {post.image ? (
          <img
            src={post.image}
            alt={`${post.region ?? "안산·시흥·화성"} ${post.workType ?? "누수탐지"} 시공 사진 - ${post.title}`}
            className="w-full h-full object-cover"
            referrerPolicy="no-referrer"
            onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }}
          />
        ) : (
          <ImageIcon className="w-12 h-12 text-muted-foreground/40" />
        )}
      </div>

      {/* 핵심 요약: 본문에서 확인된 항목만 사용 */}
      {(post.region || post.serviceNames.length > 0 || post.symptom) && (
        <section className="mt-8 p-4 rounded-xl bg-primary/5 border border-primary/20">
          <h2 className="text-sm font-bold text-primary">핵심 요약</h2>
          <p className="mt-1 text-[15px] leading-relaxed break-keep">
            {[
              post.region ? `${post.region}${post.dong ? ` ${post.dong}` : ""}${post.buildingType ? ` ${post.buildingType}` : ""} 현장` : post.buildingType ? `${post.buildingType} 현장` : null,
              post.symptom ? `문제: ${post.symptom}` : null,
              post.serviceNames.length ? `작업: ${post.serviceNames.slice(0, 3).join(", ")}` : null,
              post.methods?.length ? `점검·공법: ${post.methods.slice(0, 3).join(", ")}` : null,
            ].filter(Boolean).join(" · ")}
          </p>
        </section>
      )}

      {/* Info card — 확인되지 않은 항목은 표시하지 않음 */}
      <section className="mt-3 grid sm:grid-cols-3 gap-3">
        {post.region && (
          <div className="p-4 rounded-xl border border-border bg-card">
            <div className="text-xs text-muted-foreground">작업 지역</div>
            <div className="mt-1 font-semibold">{`${post.region}${post.dong ? ` ${post.dong}` : ""}`}</div>
          </div>
        )}
        {post.serviceNames.length > 0 && (
          <div className="p-4 rounded-xl border border-border bg-card">
            <div className="text-xs text-muted-foreground">작업 종류</div>
            <div className="mt-1 font-semibold">{post.serviceNames.join(" · ")}</div>
          </div>
        )}
        {post.symptom && (
          <div className="p-4 rounded-xl border border-border bg-card">
            <div className="text-xs text-muted-foreground">증상</div>
            <div className="mt-1 font-semibold inline-flex items-center gap-1">
              <AlertCircle className="w-4 h-4 text-primary" /> {post.symptom}
            </div>
          </div>
        )}
      </section>


      {(post.buildingType || post.parts?.length || post.methods?.length || post.pipes?.length) && (
        <section className="mt-3 grid sm:grid-cols-2 gap-3">
          {[
            ["건물 유형", post.buildingType ? [post.buildingType] : []],
            ["작업 부위", post.parts ?? []],
            ["작업 내용·공법", post.methods ?? []],
            ["배관 종류·부속", post.pipes ?? []],
          ]
            .filter(([, v]) => (v as string[]).length > 0)
            .map(([k, v]) => (
              <div key={k as string} className="p-4 rounded-xl border border-border bg-card">
                <div className="text-xs text-muted-foreground">{k as string}</div>
                <div className="mt-1 font-semibold break-keep">{(v as string[]).join(" · ")}</div>
              </div>
            ))}
        </section>
      )}

      {/* Summary */}
      {post.summary && (
        <section className="mt-8">
          <h2 className="text-lg md:text-xl font-bold">작업 요약</h2>
          <p className="mt-3 text-[15px] md:text-base leading-relaxed text-foreground/90 break-keep whitespace-pre-line">
            {post.summary}
          </p>
        </section>
      )}

      <QASection items={fieldQA(post)} />

      {/* Gallery */}
      {post.images.length > 1 && (
        <section className="mt-10">
          <h2 className="text-lg md:text-xl font-bold">현장 사진</h2>
          <div className="mt-4 grid grid-cols-2 md:grid-cols-3 gap-3">
            {post.images.slice(0, 9).map((src: string, i: number) => (
              <div key={src + i} className="aspect-square rounded-xl overflow-hidden bg-muted border border-border">
                <img
                  src={src}
                  alt={`${post.title} 시공 사진 ${i + 1}`}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                  onError={(e) => { (e.currentTarget as HTMLImageElement).style.display = "none"; }}
                />
              </div>
            ))}
          </div>
        </section>
      )}

      <CtaBlock title="안산·시흥·화성 24시간 출동" />

      {/* Naver original */}
      {post.link && (
        <div className="mt-8 text-center">
          <a
            href={NAVER_BLOG_URL}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-border bg-card text-sm font-semibold hover:border-primary hover:text-primary transition"
          >
            네이버 블로그 원문 보기 <ExternalLink className="w-4 h-4" />
          </a>
          <p className="mt-2 text-xs text-muted-foreground">원본 사진과 상세 내용은 네이버 블로그에서 확인하실 수 있습니다.</p>
        </div>
      )}

      {/* Related */}
      {related.length > 0 && (
        <section className="mt-14">
          <h2 className="text-xl md:text-2xl font-bold">관련 시공현장</h2>
          <div className="mt-5 grid grid-cols-1 sm:grid-cols-3 gap-4" onClick={() => router.invalidate()}>
            {related.map((r: BlogPost) => (
              <FieldCard key={r.slug} post={r} />
            ))}
          </div>
        </section>
      )}

      <RelatedLinks region={region} service={service} tags={post.tags} posts={index} />
    </article>
  );
}
