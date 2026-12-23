// 네이버 RSS 글을 시공사례 임시저장 행으로 바꾸는 순수 함수. 서버·브라우저 어디서든 쓸 수 있다.
import type { BlogPost } from "./blog-rss.parse";

export type CaseStatus = "draft" | "reviewed" | "published";

export const STATUS_LABEL: Record<CaseStatus, string> = {
  draft: "임시저장",
  reviewed: "검토완료",
  published: "공개",
};

/** 발행 시각을 한국 날짜(YYYY-MM-DD)로. 읽을 수 없으면 null. */
export function kstDate(pubDate: string): string | null {
  const t = new Date(pubDate).getTime();
  if (Number.isNaN(t)) return null;
  return new Date(t + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/** RSS 글 한 건을 임시저장 사례로. 승인 전에는 홈페이지에 나가지 않는다. */
export function postToDraft(post: BlogPost, today: string) {
  return {
    title: post.title,
    region: post.region,
    dong: post.dong,
    work_type: post.workType,
    building_type: post.buildingType,
    symptom: post.symptom,
    work_date: kstDate(post.pubDate) ?? today,
    image_url: post.image,
    image_urls: post.images.slice(1),
    content: post.summary,
    source_text: post.summary,
    naver_url: post.link,
    slug: post.slug,
    status: "draft" as const,
    source: "rss" as const,
    ai_status: "pending" as const,
  };
}

/** 이미 저장된 글번호는 중복, 글번호·제목을 읽을 수 없는 글은 실패로 나눈다. */
export function classifyPosts(posts: BlogPost[], existingPostIds: Iterable<string>) {
  const seen = new Set(existingPostIds);
  const fresh: BlogPost[] = [];
  let duplicates = 0;
  let failed = 0;
  for (const post of posts) {
    if (!post.postId || !post.title.trim()) failed += 1;
    else if (seen.has(post.postId)) duplicates += 1;
    else {
      seen.add(post.postId);
      fresh.push(post);
    }
  }
  return { fresh, duplicates, failed };
}
