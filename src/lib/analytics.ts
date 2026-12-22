/** Google Analytics 4 (gtag.js) — 측정 ID G-NB1B1BPQV0 */
export const GA_MEASUREMENT_ID = "G-NB1B1BPQV0";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

export function gtag(...args: unknown[]) {
  if (typeof window === "undefined") return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push(args);
}

let initialized = false;

/** gtag.js 로드 및 초기화 (중복 설치 방지) */
export function initAnalytics() {
  if (typeof window === "undefined" || initialized) return;
  if (document.querySelector(`script[data-ga4="${GA_MEASUREMENT_ID}"]`)) {
    initialized = true;
    return;
  }
  initialized = true;

  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_MEASUREMENT_ID}`;
  script.dataset.ga4 = GA_MEASUREMENT_ID;
  document.head.appendChild(script);

  window.gtag = gtag;
  gtag("js", new Date());
  gtag("config", GA_MEASUREMENT_ID, {
    send_page_view: false,
    // UTM 파라미터가 SPA 이동 후에도 유지되도록 최초 진입 URL을 기준으로 캠페인 정보를 고정
    ...captureCampaign(),
  });
  trackPageView(window.location.pathname + window.location.search);
}

type Campaign = {
  campaign_source?: string;
  campaign_medium?: string;
  campaign_name?: string;
  campaign_content?: string;
  campaign_term?: string;
};

const CAMPAIGN_KEY = "ga4_campaign";

/** 최초 진입 시 UTM 파라미터를 읽어 세션 동안 유지한다. */
export function captureCampaign(): Campaign {
  if (typeof window === "undefined") return {};
  const q = new URLSearchParams(window.location.search);
  const map: Array<[string, keyof Campaign]> = [
    ["utm_source", "campaign_source"],
    ["utm_medium", "campaign_medium"],
    ["utm_campaign", "campaign_name"],
    ["utm_content", "campaign_content"],
    ["utm_term", "campaign_term"],
  ];
  const found: Campaign = {};
  for (const [param, key] of map) {
    const v = q.get(param);
    if (v) found[key] = v;
  }
  try {
    if (Object.keys(found).length > 0) {
      sessionStorage.setItem(CAMPAIGN_KEY, JSON.stringify(found));
      return found;
    }
    const stored = sessionStorage.getItem(CAMPAIGN_KEY);
    return stored ? (JSON.parse(stored) as Campaign) : {};
  } catch {
    return found;
  }
}

export function trackPageView(path: string) {
  gtag("event", "page_view", {
    page_path: path,
    page_location: typeof window !== "undefined" ? window.location.href : undefined,
    page_title: typeof document !== "undefined" ? document.title : undefined,
  });
}

export function trackEvent(name: string, params?: Record<string, unknown>) {
  gtag("event", name, params ?? {});
}

/**
 * 링크/버튼 클릭을 위임 방식으로 추적한다. 개인정보는 전송하지 않고
 * 클릭 종류와 위치(경로)만 기록한다.
 */
export function initClickTracking() {
  if (typeof document === "undefined") return;
  document.addEventListener(
    "click",
    (e) => {
      const target = e.target as HTMLElement | null;
      const el = target?.closest?.("a, button") as HTMLAnchorElement | HTMLButtonElement | null;
      if (!el) return;

      const href = (el as HTMLAnchorElement).getAttribute?.("href") ?? "";
      const text = (el.textContent ?? "").trim().slice(0, 40);
      const base = { page_path: window.location.pathname, link_text: text };

      let event: string | null = null;
      if (href.startsWith("tel:")) event = "phone_click";
      else if (href.startsWith("sms:")) event = "sms_click";
      else if (/blog\.naver\.com|naver\.com/.test(href)) event = "naver_blog_click";
      else if (/kakao|pf\.kakao\.com|open\.kakao\.com/.test(href)) event = "kakao_click";
      else if (href === "/contact" || href.endsWith("/contact") || (el as HTMLButtonElement).type === "submit")
        event = "inquiry_click";

      if (event) trackEvent(event, base);
    },
    { capture: true },
  );
}

/**
 * 경로 유형별 추가 이벤트. page_view 와는 별개의 이벤트 이름을 사용하므로
 * 기존 이벤트와 중복 집계되지 않는다. (같은 경로에서 두 번 발생하지 않도록 가드)
 */
let lastTypedPath = "";
export function trackRouteType(pathname: string) {
  if (pathname === lastTypedPath) return;
  lastTypedPath = pathname;

  if (/^\/(service|services)(\/|$)/.test(pathname) || /^\/area\/[^/]+\/[^/]+$/.test(pathname)) {
    trackEvent("service_page_view", { page_path: pathname });
  } else if (/^\/field\//.test(pathname)) {
    trackEvent("case_page_view", { page_path: pathname });
  }
}
