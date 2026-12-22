import { createFileRoute } from "@tanstack/react-router";
import { Phone, Mail, MapPin, Clock } from "lucide-react";
import { useState } from "react";
const SITE_URL = import.meta.env.VITE_STATIC_SITE === "true" ? "https://happyseolbi.github.io/project-f1c37d59-ea7b-4a1f-84cd-a9fa29271a0e" : "https://happy-seolbi.lovable.app";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "안산·시흥·화성 누수·배관 상담·문의 | 행복한설비" },
      {
        name: "description",
        content:
          "안산·시흥·화성 누수탐지, 배관공사, 하수구막힘 상담 및 문의. 24시간 출동하는 행복한설비에 전화 또는 빠른상담으로 연락하세요.",
      },
      { property: "og:title", content: "안산·시흥·화성 누수·배관 상담·문의 | 행복한설비" },
      { property: "og:description", content: "안산·시흥·화성 누수탐지, 배관공사, 하수구막힘 상담 및 문의 | 행복한설비 010-3286-4030" },
      { property: "og:url", content: SITE_URL + "/contact" },
    ],
    links: [{ rel: "canonical", href: SITE_URL + "/contact" }],
  }),
  component: Contact,
});

function Contact() {
  const [sent, setSent] = useState(false);

  return (
    <div className="max-w-5xl mx-auto px-4 py-12 md:py-20">
      <h1 className="text-4xl md:text-5xl font-bold">문의하기</h1>
      <p className="mt-3 text-muted-foreground">빠른 상담을 원하시면 전화 주세요. 24시간 응대합니다.</p>

      <div className="mt-10 grid md:grid-cols-2 gap-8">
        <div className="space-y-4">
          <a href="tel:01032864030" className="flex items-center gap-4 p-5 rounded-2xl text-accent-foreground" style={{ background: "var(--gradient-accent)" }}>
            <Phone className="w-7 h-7" />
            <div>
              <div className="text-sm opacity-90">전화 문의 (24시간)</div>
              <div className="font-bold text-xl">010-3286-4030</div>
            </div>
          </a>
          <div className="p-5 rounded-2xl bg-card border border-border flex items-center gap-4">
            <Clock className="w-6 h-6 text-primary" />
            <div>
              <div className="font-semibold">운영 시간</div>
              <div className="text-sm text-muted-foreground">연중무휴 24시간</div>
            </div>
          </div>
          <div className="p-5 rounded-2xl bg-card border border-border flex items-center gap-4">
            <MapPin className="w-6 h-6 text-primary" />
            <div>
              <div className="font-semibold">서비스 지역</div>
              <div className="text-sm text-muted-foreground">경기 안산·시흥·화성 전 지역</div>
            </div>
          </div>
          <div className="p-5 rounded-2xl bg-card border border-border flex items-center gap-4">
            <Mail className="w-6 h-6 text-primary" />
            <div>
              <div className="font-semibold">이메일</div>
              <div className="text-sm text-muted-foreground">stind68@naver.com</div>
            </div>
          </div>
        </div>

        <form
          onSubmit={(e) => { e.preventDefault(); setSent(true); }}
          className="p-6 rounded-2xl bg-card border border-border space-y-4"
          style={{ boxShadow: "var(--shadow-card)" }}
        >
          {sent ? (
            <div className="text-center py-10">
              <div className="text-2xl font-bold text-primary">접수 완료</div>
              <p className="mt-2 text-muted-foreground">빠르게 연락드리겠습니다.</p>
            </div>
          ) : (
            <>
              <div>
                <label className="text-sm font-medium">성함</label>
                <input required className="mt-1 w-full px-3 py-2 rounded-md border border-input bg-background" />
              </div>
              <div>
                <label className="text-sm font-medium">연락처</label>
                <input required type="tel" className="mt-1 w-full px-3 py-2 rounded-md border border-input bg-background" placeholder="010-0000-0000" />
              </div>
              <div>
                <label className="text-sm font-medium">지역</label>
                <select className="mt-1 w-full px-3 py-2 rounded-md border border-input bg-background">
                  <option>안산시</option>
                  <option>시흥시</option>
                  <option>화성시</option>
                  <option>반월공단</option>
                  <option>시화공단</option>
                  <option>기타지역</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-medium">증상 / 문의 내용</label>
                <textarea required rows={4} className="mt-1 w-full px-3 py-2 rounded-md border border-input bg-background" />
              </div>
              <button type="submit" className="w-full py-3 rounded-md font-bold text-primary-foreground" style={{ background: "var(--gradient-hero)" }}>
                문의 보내기
              </button>
            </>
          )}
        </form>
      </div>
    </div>
  );
}
