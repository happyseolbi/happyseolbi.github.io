import { describe, expect, it } from "vitest";
import { parseRss } from "./blog-rss.parse";
import { activeTopics, findTopic, TOPIC_MIN_POSTS } from "./topics";

const item = (id: number, title: string, body: string) => `<item><title><![CDATA[${title}]]></title>
<link>https://blog.naver.com/stind1212/22${String(id).padStart(10, "0")}</link>
<pubDate>Mon, 0${(id % 9) + 1} Sep 2026 10:00:00 +0900</pubDate>
<description><![CDATA[${body}]]></description></item>`;

const rss = (n: number) =>
  `<rss><channel>${Array.from({ length: n }, (_, i) =>
    item(i + 1, `안산 고잔동 빌라 누수탐지 ${i + 1}`, "빌라 화장실 천장 누수 확인 후 누수탐지 진행"),
  ).join("")}</channel></rss>`;

describe("topic activation threshold", () => {
  it("minimum is 3 posts", () => expect(TOPIC_MIN_POSTS).toBe(3));

  it("villa-nusu inactive with 2 posts", () => {
    expect(findTopic(parseRss(rss(2)), "ansan", "villa-nusu")).toBeNull();
  });

  it("villa-nusu active with 3 posts", () => {
    expect(findTopic(parseRss(rss(3)), "ansan", "villa-nusu")?.posts.length).toBe(3);
  });

  it("drops back to inactive when posts fall below 3", () => {
    expect(activeTopics(parseRss(rss(3))).some((t) => t.topic.slug === "villa-nusu")).toBe(true);
    expect(activeTopics(parseRss(rss(2))).some((t) => t.topic.slug === "villa-nusu")).toBe(false);
  });

  it("duplicate RSS items are collected once", () => {
    const one = item(1, "안산 빌라 누수탐지", "빌라 누수");
    expect(parseRss(`<rss>${one}${one}</rss>`).length).toBe(1);
  });

  it("no duplicate loc+topic pages", () => {
    const keys = activeTopics(parseRss(rss(5))).map((t) => `${t.loc.slug}/${t.topic.slug}`);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
