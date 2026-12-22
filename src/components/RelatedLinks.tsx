import { Link } from "@tanstack/react-router";
import { Phone } from "lucide-react";
import { REGION_DEFS, FEATURED_SERVICES, SERVICE_DEFS, type RegionDef, type ServiceDef } from "@/lib/seo-taxonomy";

/** 관련 서비스 / 관련 지역 자동 내부링크 */
export function RelatedLinks({
  region,
  service,
  tags,
  posts,
}: {
  region?: RegionDef | null;
  service?: ServiceDef | null;
  tags?: string[];
  /** 전달되면 실제 시공현장이 있는 페이지만 링크 */
  posts?: { regionSlug: string | null; serviceSlugs: string[] }[];
}) {
  const hasService = (slug: string) =>
    !posts || posts.some((p) => p.serviceSlugs.includes(slug) && (!region || p.regionSlug === region.slug));
  const hasRegion = (slug: string) =>
    !posts || posts.some((p) => p.regionSlug === slug && (!service || p.serviceSlugs.includes(service.slug)));
  const pool = posts ? SERVICE_DEFS : FEATURED_SERVICES;
  const services: ServiceDef[] = pool
    .filter((s) => s.slug !== service?.slug && hasService(s.slug))
    .slice(0, 14);
  const regions = REGION_DEFS.filter((r) => hasRegion(r.slug));

  return (
    <section className="mt-14 border-t border-border pt-10">
      {tags && tags.length > 0 && (
        <div className="mb-8">
          <h2 className="text-lg font-bold">연관 검색 키워드</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {tags.map((t) => (
              <span key={t} className="px-2.5 py-1 rounded-full bg-secondary text-secondary-foreground text-xs">
                #{t}
              </span>
            ))}
          </div>
        </div>
      )}

      {services.length > 0 && <>
      <h2 className="text-lg font-bold">{region ? `${region.short} 관련 서비스` : "관련 서비스"}</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        {services.map((s) =>
          region ? (
            <Link
              key={s.slug}
              to="/area/$region/$service"
              params={{ region: region.slug, service: s.slug }}
              className="px-3 py-1.5 rounded-lg border border-border bg-card text-sm hover:border-primary hover:text-primary transition"
            >
              {region.short} {s.name}
            </Link>
          ) : (
            <Link
              key={s.slug}
              to="/service/$service"
              params={{ service: s.slug }}
              className="px-3 py-1.5 rounded-lg border border-border bg-card text-sm hover:border-primary hover:text-primary transition"
            >
              {s.name}
            </Link>
          ),
        )}
      </div>

      </>}
      {regions.length > 0 && <>
      <h2 className="mt-8 text-lg font-bold">관련 지역</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        {regions.map((r) => (
          <Link
            key={r.slug}
            to="/area/$region"
            params={{ region: r.slug }}
            className="px-3 py-1.5 rounded-lg border border-border bg-card text-sm hover:border-primary hover:text-primary transition"
          >
            {r.name} {service ? service.name : "설비"}
          </Link>
        ))}
      </div>
      </>}
    </section>
  );
}

export function CtaBlock({ title = "안산·시흥·화성 24시간 출동" }: { title?: string }) {
  return (
    <section className="mt-12 rounded-2xl p-6 md:p-8 text-primary-foreground text-center" style={{ background: "var(--gradient-hero)" }}>
      <div className="text-sm text-white/85">행복한설비 · 지금 바로 상담하세요</div>
      <div className="mt-1 text-2xl md:text-3xl font-bold break-keep">{title}</div>
      <div className="mt-5 flex flex-wrap gap-3 justify-center">
        <a
          href="tel:01032864030"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-lg font-bold text-accent-foreground shadow-lg"
          style={{ background: "var(--gradient-accent)" }}
        >
          <Phone className="w-5 h-5" /> 전화문의 010-3286-4030
        </a>
        <Link
          to="/contact"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-lg font-semibold bg-white/15 backdrop-blur border border-white/30 hover:bg-white/25 transition"
        >
          빠른상담
        </Link>
      </div>
    </section>
  );
}
