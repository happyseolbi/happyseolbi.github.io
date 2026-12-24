import { describe, expect, it } from "vitest";
import { parseRss } from "./blog-rss.parse";
import { storagePath, unusedImages } from "./case-images";
import { canAutoPublish, classifyPosts, hasSource, kstDate, postToDraft } from "./case-sync";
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
  image_urls: [],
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

  it("shows the main image first, then the extra photos", () => {
    const post = caseToPost(saved({ image_urls: ["https://example.com/b.jpg", "https://example.com/c.jpg"] }))!;
    expect(post.image).toBe("https://example.com/a.jpg?x=1&y=2");
    expect(post.images).toEqual(["https://example.com/a.jpg?x=1&y=2", "https://example.com/b.jpg", "https://example.com/c.jpg"]);
  });

  it("uses the first extra photo when there is no main image", () => {
    const post = caseToPost(saved({ image_url: null, image_urls: ["https://example.com/b.jpg"] }))!;
    expect(post.image).toBe("https://example.com/b.jpg");
  });
});

describe("uploaded case photos", () => {
  const up = (name: string) => `https://x.example/storage/v1/object/public/field-case-images/${name}`;

  it("deletes only photos that are no longer used after saving", () => {
    expect(unusedImages([up("a.jpg"), up("b.jpg"), up("c.jpg")], [up("b.jpg")])).toEqual([up("a.jpg"), up("c.jpg")]);
    expect(unusedImages([up("a.jpg")], [up("a.jpg")])).toEqual([]);
  });

  it("never treats an outside image address as an uploaded file", () => {
    expect(storagePath(up("a.jpg"))).toBe("a.jpg");
    expect(storagePath("https://blogthumb.pstatic.net/a.jpg")).toBeNull();
  });
});

describe("collecting Naver posts for review", () => {
  it("never adds the same Naver post twice", () => {
    const first = classifyPosts(rss, []);
    expect(first.fresh.length).toBe(1);
    const again = classifyPosts(rss, ["2230000000001"]);
    expect(again).toEqual({ fresh: [], duplicates: 1, failed: 0 });
    expect(classifyPosts([...rss, ...rss], []).fresh.length).toBe(1);
  });

  it("stores collected posts as drafts that keep the original link, address and date", () => {
    const draft = postToDraft(rss[0]!, "2026-12-23");
    expect(draft.status).toBe("draft");
    expect(draft.naver_url).toBe("https://blog.naver.com/stind1212/2230000000001");
    expect(draft.slug).toBe(rss[0]!.slug);
    expect(draft.work_date).toBe("2026-09-07");
  });

  it("uses the Korean calendar date of publication", () => {
    expect(kstDate("Mon, 07 Sep 2026 23:30:00 +0900")).toBe("2026-09-07");
    expect(kstDate("Mon, 07 Sep 2026 00:30:00 +0900")).toBe("2026-09-07");
  });

  it("an approved case keeps the address of the Naver post after its title is rewritten", () => {
    const post = caseToPost(saved({ title: "AI가 다듬은 새 제목", slug: rss[0]!.slug }))!;
    expect(post.slug).toBe(rss[0]!.slug);
  });

  it("shows cause, method and materials only when they were recorded", () => {
    expect(caseToPost(saved({ cause: "배관 노후", materials: null }))!.summary).toBe(
      "상가 주방 하수구가 막혀\n고압세척으로 해결했습니다.\n\n문제 원인: 배관 노후",
    );
  });
});

describe("automatic publishing of collected posts", () => {
  const post = (over: Partial<{ postId: string; title: string }> = {}) => ({ postId: "2230000000001", title: "안산 누수탐지", ...over });

  it("stores only posts whose original title and address can be read", () => {
    expect(hasSource(post())).toBe(true);
    expect(hasSource(post({ postId: "" }))).toBe(false);
    expect(hasSource(post({ title: "(제목 없음)" }))).toBe(false);
  });

  it("publishes a converted Naver post only when it has a title and an original address", () => {
    const row = { source: "rss", title: "안산 누수탐지", naver_url: "https://blog.naver.com/stind1212/2230000000001" };
    expect(canAutoPublish(row)).toBe(true);
    expect(canAutoPublish({ ...row, naver_url: null })).toBe(false);
    expect(canAutoPublish({ ...row, title: " " })).toBe(false);
    expect(canAutoPublish({ ...row, source: "manual" })).toBe(false);
  });
});
