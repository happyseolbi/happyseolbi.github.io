import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Copy, ExternalLink, BarChart3 } from "lucide-react";
import { NAVER_ANALYTICS_ID } from "@/lib/naver-analytics";

export const Route = createFileRoute("/admin/stats")({
  head: () => ({
    meta: [
      { title: "관리자 통계 | 행복한설비" },
      { name: "description", content: "행복한설비 관리자용 네이버 애널리틱스 통계 안내 및 유입경로 확인 화면입니다." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminStats,
});

const NA_URL = "https://analytics.naver.com/";

const REPORTS = [
  { label: "방문자 수", desc: "네이버 애널리틱스 > 방문 분석 > 방문자 수" },
  { label: "페이지 조회수", desc: "방문 분석 > 페이지뷰" },
  { label: "인기 페이지", desc: "페이지 분석 > 페이지별 조회수" },
  { label: "신규 / 재방문", desc: "방문 분석 > 재방문율" },
  { label: "평균 체류 시간", desc: "방문 분석 > 체류시간" },
  { label: "유입 경로", desc: "유입 분석 > 유입상세 / 검색어" },
];

const CHANNELS = [
  { name: "네이버 검색", how: "유입 분석 > 검색채널: 네이버" },
  { name: "네이버 블로그", how: "UTM: utm_source=naver, utm_medium=blog" },
  { name: "구글", how: "유입 분석 > 검색채널: 구글" },
  { name: "기타 검색엔진", how: "유입 분석 > 검색채널 (네이버·구글 제외)" },
  { name: "직접 방문", how: "유입 분석 > 유입상세: 직접유입" },
  { name: "외부 사이트", how: "유입 분석 > 유입상세: 사이트유입" },
];

const UTM_SERVICES = ["누수탐지", "배관공사", "하수구막힘", "고압세척", "맨홀공사", "수도공사", "기타"];

const SITE = "https://ansan-hwaseong-leak-fixers.lovable.app";

function AdminStats() {
  const [service, setService] = useState(UTM_SERVICES[0]);
  const [path, setPath] = useState("/");
  const [copied, setCopied] = useState(false);

  const utmUrl = useMemo(() => {
    const url = new URL(path.startsWith("/") ? SITE + path : path);
    url.searchParams.set("utm_source", "naver");
    url.searchParams.set("utm_medium", "blog");
    url.searchParams.set("utm_campaign", "blog");
    url.searchParams.set("utm_content", service ?? "기타");
    return url.toString();
  }, [path, service]);

  return (
    <div className="max-w-5xl mx-auto px-4 py-12 md:py-16">
      <div className="flex items-center gap-3">
        <span
          className="w-10 h-10 rounded-lg flex items-center justify-center text-primary-foreground"
          style={{ background: "var(--gradient-hero)" }}
        >
          <BarChart3 className="w-5 h-5" />
        </span>
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">관리자 통계</h1>
          <p className="text-sm text-muted-foreground">네이버 애널리틱스 사이트 ID: {NAVER_ANALYTICS_ID}</p>
        </div>
      </div>

      <a
        href={NA_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-8 inline-flex items-center gap-2 px-5 py-3 rounded-xl text-sm font-semibold text-primary-foreground"
        style={{ background: "var(--gradient-hero)" }}
      >
        네이버 애널리틱스 열기 <ExternalLink className="w-4 h-4" />
      </a>
      <p className="mt-3 text-sm text-muted-foreground">
        기간(오늘·어제·최근 7일·30일·90일) 선택과 실제 수치는 네이버 애널리틱스 화면에서 확인하실 수 있습니다.
      </p>

      <section className="mt-8">
        <h2 className="text-lg font-bold">확인할 수 있는 항목</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {REPORTS.map((r) => (
            <div
              key={r.label}
              className="p-4 rounded-xl bg-card border border-border"
              style={{ boxShadow: "var(--shadow-card)" }}
            >
              <div className="font-semibold text-sm">{r.label}</div>
              <div className="mt-1 text-xs text-muted-foreground">{r.desc}</div>
            </div>
          ))}
        </div>
      </section>

      {/* UTM 링크 생성기 */}
      <section className="mt-12">
        <h2 className="text-lg font-bold">네이버 블로그 UTM 링크 생성</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div>
            <label className="text-sm font-medium">랜딩 경로</label>
            <input
              value={path}
              onChange={(e) => setPath(e.target.value)}
              className="mt-1 w-full px-3 py-2 rounded-md border border-input bg-background text-sm"
              placeholder="/service/nusu-tamji"
            />
          </div>
          <div>
            <label className="text-sm font-medium">서비스명 (utm_content)</label>
            <select
              value={service}
              onChange={(e) => setService(e.target.value)}
              className="mt-1 w-full px-3 py-2 rounded-md border border-input bg-background text-sm"
            >
              {UTM_SERVICES.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </div>
        </div>
        <div className="mt-3 p-4 rounded-xl bg-secondary text-sm break-all">{utmUrl}</div>
        <button
          onClick={() => {
            navigator.clipboard?.writeText(utmUrl);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          }}
          className="mt-3 inline-flex items-center gap-2 px-4 py-2 rounded-md text-sm font-semibold text-primary-foreground"
          style={{ background: "var(--gradient-hero)" }}
        >
          <Copy className="w-4 h-4" /> {copied ? "복사됨" : "링크 복사"}
        </button>
      </section>

      {/* 유입경로 구분 */}
      <section className="mt-12">
        <h2 className="text-lg font-bold">유입경로 구분 기준</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {CHANNELS.map((c) => (
            <div key={c.name} className="p-4 rounded-xl bg-card border border-border">
              <div className="font-semibold text-sm">{c.name}</div>
              <div className="mt-1 text-xs text-muted-foreground">{c.how}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
