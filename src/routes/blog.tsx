import { NAVER_BLOG_URL } from "@/lib/links";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Calendar, ExternalLink, ImageIcon, ChevronRight } from "lucide-react";
import { useState } from "react";
import { blogPostsQueryOptions } from "@/lib/blog-rss.functions";
import { SERVICE_DEFS, WATER_THAWING_SLUG } from "@/lib/seo-taxonomy";
const SITE_URL = "https://ansan-hwaseong-leak-fixers.lovable.app";



export const Route = createFileRoute("/blog")({
  validateSearch: (search: Record<string, unknown>): { service?: string } => typeof search["service"] === "string" ? { service: search["service"] } : {},
  loader: ({ context }) => context.queryClient.ensureQueryData(blogPostsQueryOptions),
  head: ({ loaderData }) => {
    const firstImage = loaderData?.find((p) => !!p.image)?.image ?? null;
    return {
      meta: [
        { title: "안산·시흥·화성 누수·배관·하수구 시공현장 모음 | 행복한설비" },
        {
          name: "description",
          content:
            "안산·시흥·화성 누수탐지, 배관공사, 하수구막힘 등 실제 시공현장 사례 모음. 행복한설비의 최신 시공 현장을 확인하세요.",
        },
        { property: "og:title", content: "안산·시흥·화성 누수·배관·하수구 시공현장 모음 | 행복한설비" },
        {
          property: "og:description",
          content: "안산·시흥·화성 누수탐지, 배관공사, 하수구막힘 등 실제 시공현장 사례 모음 | 행복한설비",
        },
        { property: "og:type", content: "article" },
        { property: "og:url", content: SITE_URL + "/blog" },
        ...(firstImage ? [{ property: "og:image", content: firstImage }] : []),
        { name: "twitter:title", content: "안산·시흥·화성 누수·배관·하수구 시공현장 모음 | 행복한설비" },
        { name: "twitter:description", content: "안산·시흥·화성 누수탐지, 배관공사, 하수구막힘 등 실제 시공현장 사례 모음 | 행복한설비" },
        ...(firstImage ? [{ name: "twitter:image", content: firstImage }] : []),
      ],
      links: [{ rel: "canonical", href: SITE_URL + "/blog" }],
    };
  },

  errorComponent: () => (
    <div className="max-w-6xl mx-auto px-4 py-20 text-center">
      <h1 className="text-2xl font-bold">시공사례를 불러올 수 없습니다</h1>
      <p className="mt-2 text-muted-foreground text-sm">잠시 후 다시 시도해 주세요. 급하신 경우 전화로 문의해 주세요.</p>
      <a
        href={NAVER_BLOG_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-6 inline-flex items-center gap-1 text-primary font-semibold"
      >
        네이버 블로그에서 보기 <ExternalLink className="w-4 h-4" />
      </a>
    </div>
  ),
  component: Blog,
});

const PAGE_SIZE = 6;

function Blog() {
  const { data: posts } = useSuspenseQuery(blogPostsQueryOptions);
  const { service } = Route.useSearch();
  const activeService = SERVICE_DEFS.find((s) => s.slug === service);
  const filtered = activeService ? posts.filter((p) => p.serviceSlugs.includes(activeService.slug)) : posts;
  const [visible, setVisible] = useState(PAGE_SIZE);
  const shown = filtered.slice(0, visible);
  const hasMore = visible < filtered.length;

  return (
    <div className="max-w-6xl mx-auto px-4 py-12 md:py-20">
      <h1 className="text-3xl md:text-5xl font-bold">시공 현장 모음</h1>
      <p className="mt-3 text-muted-foreground text-sm md:text-base">
        안산·시흥·화성 지역에서 진행한 실제 시공 사례입니다. (네이버 블로그 자동 연동)
      </p>

      <nav aria-label="시공현장 서비스 필터" className="mt-6 flex flex-wrap gap-2">
        <Link to="/blog" search={{}} onClick={() => setVisible(PAGE_SIZE)} aria-current={!activeService ? "page" : undefined} className="px-3 py-1.5 rounded-lg border border-border bg-card text-sm hover:border-primary hover:text-primary">전체</Link>
        {SERVICE_DEFS.filter((s) => s.slug === WATER_THAWING_SLUG || posts.some((p) => p.serviceSlugs.includes(s.slug))).map((s) => (
          <Link key={s.slug} to="/blog" search={{ service: s.slug }} onClick={() => setVisible(PAGE_SIZE)} aria-current={activeService?.slug === s.slug ? "page" : undefined} className={`px-3 py-1.5 rounded-lg border text-sm hover:border-primary hover:text-primary ${activeService?.slug === s.slug ? "border-primary bg-secondary text-primary" : "border-border bg-card"}`}>{s.name}</Link>
        ))}
      </nav>

      {filtered.length === 0 ? (
        <div className="mt-10 text-center">
          <p className="text-muted-foreground">{activeService ? `${activeService.name} 관련 공개 시공 기록이 아직 없습니다.` : "게시글이 없습니다."}</p>
          <a
            href={NAVER_BLOG_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex items-center gap-1 text-primary font-semibold"
          >
            네이버 블로그에서 보기 <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      ) : (
        <>
          <div className="mt-8 md:mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
            {shown.map((p) => (
              <div key={p.slug} className="flex flex-col">
              <Link
                to="/field/$slug"
                params={{ slug: p.slug }}
                className="group flex flex-col rounded-2xl bg-card border border-border overflow-hidden transition hover:-translate-y-1 hover:shadow-lg"
                style={{ boxShadow: "var(--shadow-card)" }}
              >
                <div className="aspect-[16/10] w-full bg-muted overflow-hidden flex items-center justify-center">
                  {p.image ? (
                    <img
                      src={p.image}
                      alt={p.title}
                      loading="lazy"
                      className="w-full h-full object-cover transition group-hover:scale-105"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).style.display = "none";
                      }}
                    />
                  ) : (
                    <ImageIcon className="w-10 h-10 text-muted-foreground/40" />
                  )}
                </div>
                <div className="p-5 flex flex-col flex-1">
                  <div className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Calendar className="w-3 h-3" /> {p.pubDateLabel}
                  </div>
                  <h2 className="mt-2 font-bold text-base md:text-lg leading-snug line-clamp-2 group-hover:text-primary transition">
                    {p.title}
                  </h2>
                  {p.excerpt && (
                    <p className="mt-2 text-sm text-muted-foreground leading-relaxed line-clamp-2">
                      {p.excerpt}
                    </p>
                  )}
                  <div className="mt-4 pt-3 border-t border-border text-primary text-xs font-semibold inline-flex items-center gap-1">
                    자세히 보기 <ChevronRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              </Link>
              {activeService?.slug === WATER_THAWING_SLUG && p.link && (
                <a href={p.link} target="_blank" rel="noopener noreferrer" className="mt-3 text-sm font-semibold text-primary hover:underline" aria-label={`${p.title} 네이버 원문 보기`}>네이버 원문 보기 →</a>
              )}
              </div>
            ))}

          </div>

          {hasMore && (
            <div className="mt-10 text-center">
              <button
                onClick={() => setVisible((v) => v + PAGE_SIZE)}
                className="inline-flex items-center gap-2 px-7 py-3 rounded-lg font-semibold bg-primary text-primary-foreground hover:opacity-90 transition shadow"
              >
                시공현장 더보기 ({filtered.length - visible}건 남음)
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
