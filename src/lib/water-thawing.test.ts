import { describe, expect, it } from "vitest";
import { findServices, isWaterThawing, WATER_THAWING_SLUG } from "./seo-taxonomy";
import { parseRss } from "./blog-rss.parse";
import { caseToPost, type FieldCase } from "./field-cases";
import { postToCase } from "./case-sync";

describe("수도동파·해빙 실제 작업 분류", () => {
  it.each(["수도동파", "수도가 얼었을 때", "물이 얼어서 안 나옴", "수도 안 나옴", "배관 동결", "언수도", "수도 해빙", "스팀 해빙", "수도 녹이기", "동파된 수도관 복구", "공장 수도 동파", "산업시설 수도 해빙", "안산 공장 수도가 얼어 물이 나오지 않아 해빙", "화성 공장 동파로 손상된 화장실 배관 수리"])("분류: %s", (text) => {
    expect(findServices(text).map((s) => s.slug)).toContain(WATER_THAWING_SLUG);
  });
  it.each(["겨울철 한파와 추위 안내", "안산 하수구 막힘 고압세척", "화성 수도 누수 수리", "야외 수도로 겨울철 동파 예방을 고려한 부동전 교체", "수도 동파 방지 방법 안내"])("제외: %s", (text) => {
    expect(isWaterThawing(text)).toBe(false);
    expect(findServices(text).map((s) => s.slug)).not.toContain(WATER_THAWING_SLUG);
  });
  it("신규 RSS의 요약으로 분류하고 저장 후에도 원문·날짜·URL을 보존한다", () => {
    const post = parseRss(`<rss><item><title>시흥 공장 수도 복구</title><link>https://blog.naver.com/stind1212/224123456789</link><pubDate>2026-12-29T10:00:00+09:00</pubDate><description><![CDATA[<img src="https://example.com/photo.jpg">배관 동결로 스팀 해빙 작업]]></description></item></rss>`)[0]!;
    expect(post.serviceSlugs).toContain(WATER_THAWING_SLUG);
    const row = { ...postToCase(post, "2026-12-29"), id: "test" } satisfies FieldCase;
    const saved = caseToPost(row)!;
    expect(saved.serviceSlugs).toContain(WATER_THAWING_SLUG);
    expect(saved.regionSlug).toBe("siheung");
    expect(saved.link).toBe(post.link);
    expect(saved.slug).toBe(post.slug);
    expect(saved.title).toBe(post.title);
    expect(saved.image).toBe(post.image);
    expect(row.status).toBe("published");
    expect(row.ai_status).toBe("none");
  });
  it("과거 배관공사로 저장된 사례도 본문으로 추가 분류하며 원래 분류는 유지한다", () => {
    const post = caseToPost({ id: "old", title: "안산 공장 작업", region: "안산", work_type: "배관공사", building_type: "공장", work_date: "2026-12-20", image_url: null, image_urls: [], content: "모터 라인의 수도가 얼어 해빙 장비로 얼음을 녹였습니다.", naver_url: "https://blog.naver.com/stind1212/224111111111", slug: "original-slug" })!;
    expect(post.serviceSlugs).toContain(WATER_THAWING_SLUG);
    expect(post.serviceSlugs).toContain("baegwan-gongsa");
    expect(post.slug).toBe("original-slug");
    expect(post.regionSlug).toBe("ansan");
  });
});