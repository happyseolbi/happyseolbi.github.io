/** 네이버 애널리틱스 (wcslog.js) — 사이트 ID 1be8a3ca03537a0 */
export const NAVER_ANALYTICS_ID = "1be8a3ca03537a0";

declare global {
  interface Window {
    wcs_add?: Record<string, string>;
    wcs?: { inflow?: (domain?: string) => void };
    wcs_do?: (params?: unknown) => void;
  }
}

let initialized = false;

/** wcslog.js 로드 및 초기화 (중복 설치 방지) */
export function initNaverAnalytics() {
  if (typeof window === "undefined" || initialized) return;
  if (document.querySelector('script[data-naver-analytics="1"]')) {
    initialized = true;
    return;
  }
  initialized = true;

  window.wcs_add = window.wcs_add || {};
  window.wcs_add["wa"] = NAVER_ANALYTICS_ID;

  const script = document.createElement("script");
  script.async = true;
  script.src = "https://wcs.naver.net/wcslog.js";
  script.dataset.naverAnalytics = "1";
  script.onload = () => trackNaverPageView();
  document.head.appendChild(script);
}

/** SPA 페이지 이동 시 조회 기록 */
export function trackNaverPageView() {
  if (typeof window === "undefined") return;
  try {
    window.wcs_add = window.wcs_add || {};
    window.wcs_add["wa"] = NAVER_ANALYTICS_ID;
    if (window.wcs?.inflow) window.wcs.inflow();
    if (typeof window.wcs_do === "function") window.wcs_do();
  } catch {
    // 추적 실패가 페이지 동작에 영향을 주지 않도록 무시
  }
}
