import { Link, Outlet, useLocation } from "@tanstack/react-router";
import { Phone, Menu, X, Droplets } from "lucide-react";
import { useState } from "react";
import { NAVER_BLOG_URL } from "@/lib/links";

const PHONE = "010-3286-4030";
const PHONE_TEL = "tel:01032864030";

const nav = [
  { to: "/", label: "홈" },
  { to: "/services", label: "서비스" },
  { to: "/blog", label: "시공 현장", external: NAVER_BLOG_URL },
  { to: "/contact", label: "문의" },
] as const;

export function SiteLayout() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <header className="sticky top-0 z-40 bg-background/85 backdrop-blur border-b border-border">
        <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 font-bold text-lg">
            <span className="w-9 h-9 rounded-lg flex items-center justify-center text-primary-foreground" style={{ background: "var(--gradient-hero)" }}>
              <Droplets className="w-5 h-5" />
            </span>
            <span>행복한설비</span>
          </Link>
          <nav className="hidden md:flex items-center gap-1">
            {nav.map((n) =>
              "external" in n ? (
                <a
                  key={n.to}
                  href={n.external}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 rounded-md text-sm font-medium transition-colors text-foreground hover:bg-secondary"
                >
                  {n.label}
                </a>
              ) : (
              <Link
                key={n.to}
                to={n.to}
                className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                  pathname === n.to ? "text-primary bg-secondary" : "text-foreground hover:bg-secondary"
                }`}
              >
                {n.label}
              </Link>
              ),
            )}
            <a
              href={PHONE_TEL}
              className="ml-2 inline-flex items-center gap-2 px-4 py-2 rounded-md text-sm font-semibold text-accent-foreground shadow-sm"
              style={{ background: "var(--gradient-accent)" }}
            >
              <Phone className="w-4 h-4" /> {PHONE}
            </a>
          </nav>
          <button className="md:hidden p-2" onClick={() => setOpen(!open)} aria-label="메뉴">
            {open ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
        {open && (
          <div className="md:hidden border-t border-border bg-background">
            <div className="px-4 py-3 flex flex-col gap-1">
              {nav.map((n) =>
                "external" in n ? (
                  <a
                    key={n.to}
                    href={n.external}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => setOpen(false)}
                    className="px-3 py-3 rounded-md text-base text-foreground"
                  >
                    {n.label}
                  </a>
                ) : (
                <Link
                  key={n.to}
                  to={n.to}
                  onClick={() => setOpen(false)}
                  className={`px-3 py-3 rounded-md text-base ${
                    pathname === n.to ? "text-primary bg-secondary" : "text-foreground"
                  }`}
                >
                  {n.label}
                </Link>
                ),
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-border bg-secondary/50 mt-16">
        <div className="max-w-6xl mx-auto px-4 py-10 grid gap-6 md:grid-cols-3 text-sm">
          <div>
            <div className="font-bold text-base mb-2">행복한설비</div>
            <p className="text-muted-foreground">안산·시흥·화성 지역 전문 누수탐지 업체. 정확한 진단, 빠른 출동.</p>
          </div>
          <div>
            <div className="font-semibold mb-2">연락처</div>
            <p className="text-muted-foreground">전화: {PHONE}</p>
            <p className="text-muted-foreground">운영: 연중무휴 24시간</p>
          </div>
          <div>
            <div className="font-semibold mb-2">서비스 지역</div>
            <p className="text-muted-foreground">경기도 안산시 전 지역</p>
            <p className="text-muted-foreground">경기도 시흥시 전 지역</p>
            <p className="text-muted-foreground">경기도 화성시 전 지역</p>
          </div>
        </div>
        <div className="text-center py-4 text-xs text-muted-foreground border-t border-border">
          © 2026 행복한설비. All rights reserved.
        </div>
      </footer>

      {/* 모바일 고정 전화 버튼 */}
      <a
        href={PHONE_TEL}
        className="md:hidden fixed bottom-5 right-5 z-50 inline-flex items-center gap-2 px-5 py-4 rounded-full font-bold text-accent-foreground shadow-lg"
        style={{ background: "var(--gradient-accent)", boxShadow: "var(--shadow-elegant)" }}
        aria-label="전화 문의"
      >
        <Phone className="w-5 h-5" /> 전화 문의
      </a>
    </div>
  );
}
