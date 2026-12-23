import { describe, expect, it } from "vitest";
import { parseRss } from "./blog-rss.parse";
import { caseToPost, mergeCases, type FieldCase } from "./field-cases";

const rss = parseRss(`<rss><item><title><![CDATA[안산 고잔동 빌라 누수탐지]]></title>
<link>https://blog.naver.com/stind1212/2230000000001</link>
<pubDate>Mon, 07 Sep 2026 10:00:00 +0900</pubDate>
<description><![CDATA[빌라 화장실 천장 누수 확인 후 누수탐지 진행]]></description></item></rss>`);

const saved = (over: Partial<FieldCase> = {}): FieldCase => ({
  id: "11111111-2222-3333-4444-555555555555",
  title: "시흥 정왕동 상가 하수구 막힘 해결",
  region: "시흥",
  work_type: "하수구막힘",
  building_type: "상가",
  work_date: "2026-12-01",
  image_url: "https://example.com/a.jpg?x=1&y=2",
  content: "상가 주방 하수구가 막혀\n고압세척으로 해결했습니다.",
  naver_url: null,
  ...over,
});

describe("saved field cases on the existing case pages", () => {
  it("keeps every stored field", () => {
    const post = caseToPost(saved())!;
    expect(post.title).toBe("시흥 정왕동 상가 하수구 막힘 해결");
    expect(post.region).toBe("시흥");
    expect(post.regionSlug).toBe("siheung");
    expect(post.workType).toBe("하수구막힘");
    expect(post.buildingType).toBe("상가");
    expect(post.pubDateLabel).toBe("2026.12.01");
    expect(post.image).toBe("https://example.com/a.jpg?x=1&y=2");
    expect(post.summary).toBe("상가 주방 하수구가 막혀\n고압세척으로 해결했습니다.");
    expect(post.link).toBe("");
  });

  it("shows saved cases together with RSS posts, newest first", () => {
    const merged = mergeCases(rss, [saved()]);
    expect(merged.map((p) => p.title)).toEqual(["시흥 정왕동 상가 하수구 막힘 해결", "안산 고잔동 빌라 누수탐지"]);
  });

  it("leaves RSS posts untouched when nothing is saved", () => {
    expect(mergeCases(rss, [])).toEqual(rss);
  });

  it("gives a saved case with the same title its own address", () => {
    const merged = mergeCases(rss, [saved({ title: "안산 고잔동 빌라 누수탐지" })]);
    expect(merged.length).toBe(2);
    expect(new Set(merged.map((p) => p.slug)).size).toBe(2);
  });

  it("a saved case replaces the RSS post of the same Naver post and keeps its address", () => {
    const merged = mergeCases(rss, [saved({ title: "수정된 제목", naver_url: "https://blog.naver.com/stind1212/2230000000001" })]);
    expect(merged.length).toBe(1);
    expect(merged[0]?.title).toBe("수정된 제목");
    expect(merged[0]?.slug).toBe(rss[0]?.slug);
  });
});
