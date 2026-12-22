import { QASection } from "@/components/QASection";
import { groupQA } from "@/lib/geo-qa";
import { NAVER_BLOG_URL } from "@/lib/links";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";
import { blogPostsQueryOptions } from "@/lib/blog-rss.functions";
import { findTopic, summarizeTopic, TOPIC_MIN_POSTS } from "@/lib/topics";
import { FieldGrid } from "@/components/FieldCard";
import { CtaBlock } from "@/components/RelatedLinks";

const SITE_URL = import.meta.env.VITE_STATIC_SITE === "true" ? "https://happyseolbi.github.io/project-f1c37d59-ea7b-4a1f-84cd-a9fa29271a0e" : "https://happy-seolbi.lovable.app";

export const Route = createFileRoute("/topic/$loc/$topic")({
  loader: async ({ context, params }) => {
    const posts = await context.queryClient.ensureQueryData(blogPostsQueryOptions);
    const t = findTopic(posts, params.loc, params.topic);
    // 기준 미만이면 페이지 자체를 만들지 않음
    if (!t || t.posts.length < TOPIC_MIN_POSTS) throw notFound();
    const summary = summarizeTopic(t.loc.name, t.topic.name, t.posts);
    const items = t.posts.slice(0, 30).map((p) => ({ slug: p.slug, title: p.title, area: [p.region, p.dong].filter(Boolean).join(" "), problem: p.symptom, work: p.serviceNames.slice(0, 3).join(", ") }));
    return { locName: t.loc.name, topicName: t.topic.name, posts: t.posts.slice(0, 30), total: t.posts.length, summary, items };
  },
  head: ({ params, loaderData }) => {
    if (!loaderData) return { meta: [{ title: "페이지를 찾을 수 없습니다 | 행복한설비" }, { name: "robots", content: "noindex" }] };
    const { locName, topicName, posts, total } = loaderData;
    const url = `${SITE_URL}/topic/${params.loc}/${params.topic}`;
    const title = `${locName} ${topicName} 시공사례 ${total}건 | 행복한설비`;
    const latest = posts[0];
    const desc = `${loaderData.summary} 최근 사례: ${latest.title}`.slice(0, 150);
    const image = posts.find((p) => p.image)?.image ?? null;
    return {
      meta: [
        { title },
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
              { "@type": "ListItem", position: 2, name: "시공현장", item: `${SITE_URL}/blog` },
              { "@type": "ListItem", position: 3, name: `${locName} ${topicName}`, item: url },
            ],
          }),
        },
      ],
    };
  },
  notFoundComponent: () => (
    <div className="max-w-3xl mx-auto px-4 py-20 text-center">
      <h1 className="text-2xl font-bold">페이지를 찾을 수 없습니다</h1>
      <a href={NAVER_BLOG_URL} target="_blank" rel="noopener noreferrer" className="mt-6 inline-block text-primary font-semibold">← 시공현장 목록으로</a>
    </div>
  ),
  component: TopicPage,
});

function TopicPage() {
  const { locName, topicName, posts, total, summary, items } = Route.useLoaderData();
  return (
    <div className="max-w-6xl mx-auto px-4 py-8 md:py-12">
      <nav aria-label="Breadcrumb" className="text-xs md:text-sm text-muted-foreground flex items-center gap-1 flex-wrap">
        <Link to="/" className="hover:text-primary">홈</Link>
        <ChevronRight className="w-3 h-3" />
        <a href={NAVER_BLOG_URL} target="_blank" rel="noopener noreferrer" className="hover:text-primary">시공현장</a>
        <ChevronRight className="w-3 h-3" />
        <span className="text-foreground">{locName} {topicName}</span>
      </nav>
      <header className="mt-5">
        <h1 className="text-2xl md:text-4xl font-bold break-keep">{locName} {topicName} 시공사례</h1>
        <p className="mt-3 text-muted-foreground break-keep">
          {summary}
        </p>
      </header>
      <section className="mt-6" aria-label="현장 요약">
        <h2 className="text-lg font-bold">현장별 요약 ({total}곳)</h2>
        <ul className="mt-3 divide-y divide-border rounded-xl border border-border bg-card">
          {items.map((it) => (
            <li key={it.slug}>
              <Link to="/field/$slug" params={{ slug: it.slug }} className="block px-4 py-3 hover:bg-muted transition">
                <div className="font-semibold text-sm break-keep">{it.title}</div>
                <div className="mt-1 text-xs text-muted-foreground flex flex-wrap gap-x-3 gap-y-1">
                  {it.area && <span>지역: {it.area}</span>}
                  {it.problem && <span>문제: {it.problem}</span>}
                  {it.work && <span>작업: {it.work}</span>}
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <QASection items={groupQA(`${locName} ${topicName}`, posts)} note="이 페이지에 모인 실제 현장 정보를 집계했습니다." />
      <section className="mt-8">
        <FieldGrid posts={posts} />
      </section>
      <CtaBlock title={`${locName} ${topicName} 상담`} />
    </div>
  );
}
