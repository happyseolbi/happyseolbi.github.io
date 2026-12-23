import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
  useRouterState,
} from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { SiteLayout } from "@/components/SiteLayout";
import { initAnalytics, initClickTracking, trackPageView, trackRouteType } from "@/lib/analytics";
import { initNaverAnalytics, trackNaverPageView } from "@/lib/naver-analytics";
import { supabase } from "@/integrations/supabase/client";

import appCss from "../styles.css?url";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold">페이지를 찾을 수 없습니다</h2>
        <div className="mt-6">
          <Link to="/" className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90">
            홈으로
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: unknown; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold">페이지를 불러올 수 없습니다</h1>
        <p className="mt-2 text-sm text-muted-foreground">{(error as Error).message}</p>
        <button
          onClick={() => { router.invalidate(); reset(); }}
          className="mt-6 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >
          다시 시도
        </button>
      </div>
    </div>
  );
}

const SITE_URL = import.meta.env.VITE_STATIC_SITE === "true" ? "https://happyseolbi.github.io" : "https://happy-seolbi.lovable.app";
const SITE_OG_IMAGE = "https://pub-bb2e103a32db4e198524a2e9ed8f35b4.r2.dev/10468cdc-ccf5-434c-95c6-2be8d81ac1fa/id-preview-65b6e905--80cfa578-1436-4cfe-a842-c02e3cd03a24.lovable.app-1779154644722.png";

const LOCAL_BUSINESS_JSONLD = {
  "@context": "https://schema.org",
  "@type": "Plumber",
  name: "행복한설비",
  description:
    "안산·시흥·화성 누수탐지·배관공사·하수구막힘·맨홀공사·고압세척 전문업체. 반월공단·시화공단 출장 가능.",
  url: SITE_URL,
  sameAs: ["https://blog.naver.com/stind1212"],
  image: SITE_OG_IMAGE,
  telephone: "+82-10-3286-4030",
  priceRange: "₩₩",
  areaServed: [
    { "@type": "City", name: "안산시" },
    { "@type": "City", name: "시흥시" },
    { "@type": "City", name: "화성시" },
    { "@type": "City", name: "수원시" },
    { "@type": "City", name: "군포시" },
    { "@type": "City", name: "성남시" },
    { "@type": "City", name: "서울특별시" },
    { "@type": "Place", name: "반월공단" },
    { "@type": "Place", name: "시화공단" },
  ],
  address: {
    "@type": "PostalAddress",
    addressLocality: "안산시",
    addressRegion: "경기도",
    addressCountry: "KR",
  },
  openingHoursSpecification: [
    {
      "@type": "OpeningHoursSpecification",
      dayOfWeek: [
        "Monday",
        "Tuesday",
        "Wednesday",
        "Thursday",
        "Friday",
        "Saturday",
        "Sunday",
      ],
      opens: "00:00",
      closes: "23:59",
    },
  ],
  contactPoint: {
    "@type": "ContactPoint",
    telephone: "+82-10-3286-4030",
    contactType: "customer service",
    areaServed: "KR",
    availableLanguage: ["Korean"],
  },
};

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "format-detection", content: "telephone=yes" },
      { name: "theme-color", content: "#0c4a6e" },
      { title: "안산·시흥·화성 누수탐지·배관공사·하수구막힘 전문 | 행복한설비" },
      {
        name: "description",
        content:
          "안산·시흥·화성 누수탐지, 배관공사, 하수구막힘 전문 행복한설비. 누수탐지부터 배관공사, 맨홀공사, 고압세척까지 빠른 방문과 꼼꼼한 시공으로 해결해드립니다.",
      },
      {
        name: "keywords",
        content:
          "안산누수탐지, 안산배관공사, 안산하수구막힘, 시흥누수탐지, 화성누수탐지, 반월공단배관공사, 시화공단누수탐지, 안산맨홀공사, 안산고압세척",
      },
      { name: "author", content: "행복한설비" },
      { name: "robots", content: "index, follow" },
      { property: "og:site_name", content: "행복한설비" },
      { property: "og:locale", content: "ko_KR" },
      { property: "og:type", content: "website" },
      { property: "og:title", content: "안산·시흥·화성 누수탐지·배관공사·하수구막힘 전문 | 행복한설비" },
      {
        property: "og:description",
        content:
          "안산·시흥·화성 누수탐지, 배관공사, 하수구막힘 전문 행복한설비. 누수탐지부터 배관공사, 맨홀공사, 고압세척까지 빠른 방문과 꼼꼼한 시공으로 해결해드립니다.",
      },
      { property: "og:image", content: SITE_OG_IMAGE },
      { property: "og:url", content: SITE_URL },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "twitter:title", content: "안산·시흥·화성 누수탐지·배관공사·하수구막힘 전문 | 행복한설비" },
      {
        name: "twitter:description",
        content:
          "안산·시흥·화성 누수탐지, 배관공사, 하수구막힘 전문 행복한설비. 누수탐지부터 배관공사, 맨홀공사, 고압세척까지 빠른 방문과 꼼꼼한 시공으로 해결해드립니다.",
      },
      { name: "twitter:image", content: SITE_OG_IMAGE },
      { name: "naver-site-verification", content: "665a11906a9349a2c538569ed9ffe19e5ea7053d" },
    ],
    links: [{ rel: "stylesheet", href: appCss }],
    scripts: [
      {
        type: "application/ld+json",
        children: JSON.stringify(LOCAL_BUSINESS_JSONLD),
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

function RootShell({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <head><HeadContent /></head>
      <body>{children}<Scripts /></body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  const search = useRouterState({ select: (s) => s.location.searchStr });
  const firstRun = useRef(true);
  const router = useRouter();

  // 로그인 상태가 바뀔 때만 화면과 캐시를 새로 고친다.
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      void router.invalidate();
      if (event !== "SIGNED_OUT") void queryClient.invalidateQueries();
    });
    return () => data.subscription.unsubscribe();
  }, [router, queryClient]);

  useEffect(() => {
    initAnalytics();
    initClickTracking();
    initNaverAnalytics();
  }, []);

  useEffect(() => {
    const path = pathname + (search ? `?${search.replace(/^\?/, "")}` : "");
    if (firstRun.current) {
      firstRun.current = false;
      trackRouteType(pathname);
      return;
    }
    const t = setTimeout(() => {
      trackPageView(path);
      trackRouteType(pathname);
      trackNaverPageView();
    }, 300);
    return () => clearTimeout(t);
  }, [pathname, search]);

  return (
    <QueryClientProvider client={queryClient}>
      <SiteLayout />
    </QueryClientProvider>
  );
}
