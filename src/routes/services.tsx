import { createFileRoute, Link } from "@tanstack/react-router";
import { Droplets, Search, Wrench, Flame, Building2, ShowerHead } from "lucide-react";

export const Route = createFileRoute("/services")({
  head: () => ({
    meta: [
      { title: "안산·시흥·화성 누수·배관·하수구 서비스 안내 | 행복한설비" },
      {
        name: "description",
        content:
          "안산·시흥·화성 누수탐지, 배관공사, 하수구막힘, 맨홀공사, 고압세척 서비스 안내. 정확한 진단과 꼼꼼한 시공으로 해결하는 행복한설비입니다.",
      },
      { property: "og:title", content: "안산·시흥·화성 누수·배관·하수구 서비스 안내 | 행복한설비" },
      {
        property: "og:description",
        content: "안산·시흥·화성 누수탐지, 배관공사, 하수구막힘, 맨홀공사, 고압세척 서비스 안내 | 행복한설비",
      },
      { property: "og:url", content: "https://ansan-hwaseong-leak-fixers.lovable.app/services" },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
    links: [{ rel: "canonical", href: "https://ansan-hwaseong-leak-fixers.lovable.app/services" }],
  }),
  component: Services,
});

const items = [
  { icon: Search, t: "누수탐지", d: "청음기·열화상 카메라로 정확한 누수 위치 탐지." },
  { icon: Wrench, t: "수도·하수배관공사", d: "급수관·배수관 누수 진단 및 신설·교체 공사." },
  { icon: ShowerHead, t: "하수구고압세척", d: "고압 세척으로 하수구 막힘 및 노후 배관 청소." },
  { icon: Building2, t: "옥상·외벽 방수", d: "원인 분석 후 우레탄·시트 방수 시공." },
  { icon: Droplets, t: "내시경 배관 검사", d: "고화질 내시경 카메라로 배관 내부 점검." },
  { icon: Flame, t: "누수 부위 시공", d: "발견된 누수 부위 즉시 보수 가능." },
];

function Services() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-12 md:py-20">
      <h1 className="text-4xl md:text-5xl font-bold">서비스 안내</h1>
      <p className="mt-3 text-muted-foreground">누수의 종류와 위치에 따라 최적의 진단 방법을 적용합니다.</p>
      <div className="mt-10 grid md:grid-cols-2 lg:grid-cols-3 gap-5">
        {items.map((s) => (
          <div key={s.t} className="p-6 rounded-2xl bg-card border border-border" style={{ boxShadow: "var(--shadow-card)" }}>
            <s.icon className="w-9 h-9 text-primary" />
            <h3 className="mt-4 font-bold text-lg">{s.t}</h3>
            <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{s.d}</p>
          </div>
        ))}
      </div>

      <Link to="/service/$service" params={{ service: "water-freezing-thawing" }} className="mt-5 block p-6 rounded-2xl bg-card border border-border" style={{ boxShadow: "var(--shadow-card)" }}>
        <Droplets className="w-9 h-9 text-primary" />
        <h3 className="mt-4 font-bold text-lg">수도동파·해빙</h3>
        <p className="mt-2 text-sm text-muted-foreground leading-relaxed">겨울철 수도 동파, 배관 동결, 언수도 해빙 및 공장·상가·주택 수도 복구 작업</p>
      </Link>

      <div className="mt-16 p-8 rounded-2xl bg-secondary/50">
        <h2 className="text-2xl font-bold">진행 순서</h2>
        <ol className="mt-5 grid md:grid-cols-4 gap-4">
          {["전화 접수", "현장 방문 진단", "견적 안내", "시공 완료"].map((s, i) => (
            <li key={s} className="p-4 bg-card rounded-xl border border-border">
              <div className="text-primary font-bold">STEP {i + 1}</div>
              <div className="mt-1 font-semibold">{s}</div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
