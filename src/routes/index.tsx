import { NAVER_BLOG_URL } from "@/lib/links";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Phone, ShieldCheck, Clock, MapPin, Wrench, Droplets, Search, CheckCircle2 } from "lucide-react";
import { blogPostsQueryOptions } from "@/lib/blog-rss.functions";
import { REGION_DEFS, FEATURED_SERVICES } from "@/lib/seo-taxonomy";
import { FieldGrid } from "@/components/FieldCard";
const SITE_URL = "https://ansan-hwaseong-leak-fixers.lovable.app";

const TITLE = "안산·시흥·화성 누수탐지·배관공사·하수구막힘 전문 | 행복한설비";
const DESC =
  "안산·시흥·화성 누수탐지, 배관공사, 하수구막힘 전문 행복한설비. 누수탐지부터 배관공사, 맨홀공사, 고압세척까지 빠른 방문과 꼼꼼한 시공으로 해결해드립니다.";

export const Route = createFileRoute("/")({
  loader: ({ context }) => context.queryClient.ensureQueryData(blogPostsQueryOptions),
  head: ({ loaderData }) => {
    const firstImage = Array.isArray(loaderData) ? loaderData.find((p) => !!p.image)?.image ?? null : null;
    return {
      meta: [
        { title: TITLE },
        { name: "description", content: DESC },
        { property: "og:title", content: TITLE },
        { property: "og:description", content: DESC },
        { property: "og:type", content: "website" },
        { property: "og:url", content: SITE_URL + "/" },
        { name: "twitter:card", content: "summary_large_image" },
        { name: "twitter:title", content: TITLE },
        { name: "twitter:description", content: DESC },
        ...(firstImage ? [{ property: "og:image", content: firstImage }, { name: "twitter:image", content: firstImage }] : []),
      ],
      links: [{ rel: "canonical", href: SITE_URL + "/" }],
    };
  },
  errorComponent: () => (
    <div className="max-w-3xl mx-auto px-4 py-20 text-center text-muted-foreground">
      시공 현장을 불러오는 중 문제가 발생했습니다. 잠시 후 다시 시도해주세요.
    </div>
  ),
  component: Home,
});

function Home() {
  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden text-primary-foreground" style={{ background: "var(--gradient-hero)" }}>
        <div className="max-w-6xl mx-auto px-4 py-20 md:py-32">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur text-sm mb-5">
            <MapPin className="w-4 h-4" /> 안산·시흥·화성 지역 전문
          </div>
          <h1 className="text-4xl md:text-6xl font-bold leading-tight max-w-3xl break-keep">
            안산 · 시흥 · 화성<br />누수탐지 배관공사
          </h1>
          <p className="mt-5 text-lg md:text-xl text-white/85 max-w-2xl break-keep">
            누수탐지 · 배관공사 · 하수구막힘 · 맨홀공사 · 고압세척<br />
            반월공단 · 시화공단 포함 빠른 방문, 꼼꼼한 시공으로 정확하게 해결해드립니다.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href="tel:01032864030"
              aria-label="행복한설비 전화문의 010-3286-4030"
              className="inline-flex items-center gap-2 px-6 py-4 rounded-lg font-bold text-accent-foreground shadow-lg text-lg"
              style={{ background: "var(--gradient-accent)" }}
            >
              <Phone className="w-6 h-6" /> 전화문의 010-3286-4030
            </a>
            <a
              href="sms:01032864030?body=%EC%95%88%EB%85%95%ED%95%98%EC%84%B8%EC%9A%94.%20%EC%82%AC%EC%A7%84%20%EC%83%81%EB%8B%B4%20%EC%9A%94%EC%B2%AD%EB%93%9C%EB%A6%BD%EB%8B%88%EB%8B%A4.%20%EC%A6%9D%EC%83%81%3A%20"
              aria-label="문자로 사진 보내기, 010-3286-4030"
              className="inline-flex items-center gap-2 px-6 py-4 rounded-lg font-semibold bg-white/15 backdrop-blur border border-white/30 hover:bg-white/25 transition text-lg"
            >
              문자로 사진 보내기
            </a>
          </div>
        </div>
      </section>

      {/* 최근 시공 현장 */}
      <RecentSites />

      {/* Trust badges */}
      <section className="border-b border-border bg-card">
        <div className="max-w-6xl mx-auto px-4 py-8 grid grid-cols-2 md:grid-cols-4 gap-6 text-center">
          {[
            { icon: Clock, t: "24시간 출동", d: "연중무휴" },
            { icon: ShieldCheck, t: "비파괴 진단", d: "벽체 손상 없음" },
            { icon: Wrench, t: "20년 경력", d: "베테랑 기술진" },
            { icon: CheckCircle2, t: "1년 무상 보증", d: "1년 이내 재발 시 무상" },
          ].map((b) => (
            <div key={b.t} className="flex flex-col items-center gap-1">
              <b.icon className="w-7 h-7 text-primary" />
              <div className="font-semibold">{b.t}</div>
              <div className="text-xs text-muted-foreground">{b.d}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Services */}
      <section className="max-w-6xl mx-auto px-4 py-16 md:py-24">
        <h2 className="text-3xl md:text-4xl font-bold text-center">주요 서비스</h2>
        <p className="mt-3 text-center text-muted-foreground">정확한 진단과 깔끔한 시공</p>
        <div className="mt-10 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {[
            { icon: Search, slug: "nusu-tamji", t: "누수탐지", d: "청음기·열화상 카메라로 정확한 누수 위치 탐지" },
            { icon: Wrench, slug: "sudo-baegwan", t: "수도·하수배관공사", d: "급수관·배수관 누수 진단 및 신설·교체 공사" },
            { icon: Droplets, slug: "gowap-secheok", t: "하수구고압세척", d: "고압 세척으로 하수구 막힘 및 노후 배관 청소" },
            { icon: Droplets, slug: "water-freezing-thawing", t: "수도동파·해빙", d: "겨울철 수도 동파, 배관 동결, 언수도 해빙 및 공장·상가·주택 수도 복구 작업" },
          ].map((s) => (
            <Link
              key={s.t}
              to="/service/$service"
              params={{ service: s.slug }}
              className="p-6 rounded-2xl bg-card border border-border transition hover:-translate-y-1 hover:border-primary"
              style={{ boxShadow: "var(--shadow-card)" }}
            >
              <s.icon className="w-9 h-9 text-primary" />
              <h3 className="mt-4 font-bold text-lg">{s.t}</h3>
              <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{s.d}</p>
            </Link>
          ))}
        </div>

        {/* 서비스별 바로가기 */}
        <div className="mt-10">
          <h3 className="text-lg font-bold">서비스별 바로가기</h3>
          <div className="mt-3 flex flex-wrap gap-2">
            {FEATURED_SERVICES.map((s) => (
              <Link
                key={s.slug}
                to="/service/$service"
                params={{ service: s.slug }}
                className="px-3 py-1.5 rounded-lg border border-border bg-card text-sm hover:border-primary hover:text-primary transition"
              >
                {s.name}
              </Link>
            ))}
          </div>
        </div>

        <div className="text-center mt-8">
          <Link to="/services" className="text-primary font-semibold hover:underline">전체 서비스 보기 →</Link>
        </div>
      </section>

      {/* 지역별 서비스 */}
      <section className="bg-secondary/40 py-16">
        <div className="max-w-6xl mx-auto px-4">
          <h2 className="text-3xl font-bold text-center">지역별 서비스</h2>
          <p className="mt-3 text-center text-muted-foreground">안산·시흥·화성·수원·군포·성남·서울 출동 가능</p>
          <div className="mt-8 grid sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {REGION_DEFS.map((r) => (
              <div key={r.slug} className="p-6 rounded-xl bg-card border border-border">
                <MapPin className="w-6 h-6 text-primary" />
                <h3 className="mt-2 font-bold text-lg">
                  <Link to="/area/$region" params={{ region: r.slug }} className="hover:text-primary">
                    {r.name} 누수탐지·배관공사
                  </Link>
                </h3>
                <p className="text-sm text-muted-foreground mt-1">{r.desc}</p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {FEATURED_SERVICES.slice(0, 6).map((s) => (
                    <Link
                      key={s.slug}
                      to="/area/$region/$service"
                      params={{ region: r.slug, service: s.slug }}
                      className="px-2.5 py-1 rounded-md bg-secondary text-secondary-foreground text-xs hover:text-primary transition"
                    >
                      {r.short} {s.name}
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 대표 시공사례 */}
      <FeaturedSites />

      {/* CTA */}
      <section className="max-w-6xl mx-auto px-4 py-16">
        <div className="rounded-3xl p-10 md:p-14 text-center text-primary-foreground" style={{ background: "var(--gradient-hero)", boxShadow: "var(--shadow-elegant)" }}>
          <h2 className="text-3xl md:text-4xl font-bold">지금 바로 상담하세요</h2>
          <p className="mt-3 text-white/85">행복한설비 · 안산·시흥·화성 · 전화 한 통이면 빠르게 출동합니다</p>
          <a href="tel:01032864030" className="mt-6 inline-flex items-center gap-2 px-7 py-4 rounded-lg font-bold bg-white text-primary shadow-lg">
            <Phone className="w-5 h-5" /> 010-3286-4030
          </a>
        </div>
      </section>
    </>
  );
}

function RecentSites() {
  const { data: posts } = useSuspenseQuery(blogPostsQueryOptions);
  const items = posts.slice(0, 6);

  return (
    <section className="max-w-6xl mx-auto px-4 py-14 md:py-20">
      <div className="flex items-end justify-between flex-wrap gap-3">
        <div>
          <h2 className="text-2xl md:text-3xl font-bold">최근 시공 현장</h2>
          <p className="mt-2 text-sm md:text-base text-muted-foreground">
            안산·시흥·화성에서 진행한 최신 누수탐지·설비 시공 사례입니다
          </p>
        </div>
        <a href={NAVER_BLOG_URL} target="_blank" rel="noopener noreferrer" className="text-primary text-sm font-semibold hover:underline">
          전체 보기 →
        </a>
      </div>

      <FieldGrid posts={items} />

      {items.length > 0 && (
        <div className="mt-10 text-center">
          <a
            href={NAVER_BLOG_URL} target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-7 py-3 rounded-lg font-semibold bg-primary text-primary-foreground hover:opacity-90 transition shadow"
          >
            시공현장 더보기
          </a>
        </div>
      )}
    </section>
  );
}

function FeaturedSites() {
  const { data: posts } = useSuspenseQuery(blogPostsQueryOptions);
  // 지역·서비스가 모두 분류된 글을 대표 사례로 자동 선정
  const featured = posts.filter((p) => p.regionSlug && p.serviceSlugs.length > 0).slice(0, 3);
  if (featured.length === 0) return null;

  return (
    <section className="max-w-6xl mx-auto px-4 py-16">
      <h2 className="text-2xl md:text-3xl font-bold text-center">대표 시공사례</h2>
      <p className="mt-3 text-center text-muted-foreground">지역별·서비스별로 분류된 주요 현장</p>
      <FieldGrid posts={featured} />
    </section>
  );
}
