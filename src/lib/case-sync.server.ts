// 네이버 RSS 신규 글 수집. RSS가 준 내용 그대로 저장해 바로 공개한다. 서버 전용 (서비스 권한으로 저장).
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { parseRss, RSS_URL } from "./blog-rss.parse";
import { classifyPosts, hasSource, kstDate, postToCase } from "./case-sync";

export type SyncResult = {
  runId: string | null;
  ok: boolean;
  found: number;
  added: number;
  duplicates: number;
  failed: number;
  error: string | null;
};

const short = (e: unknown) => (e instanceof Error ? e.message : String(e)).slice(0, 500);

/**
 * 예전 방식으로 들어와 손대지 않은 채 대기 중인 수집 글을 RSS 내용 그대로 공개한다.
 * 관리자가 고치거나 직접 임시저장으로 내린 글(대기 표시가 없는 글)은 건드리지 않는다.
 */
async function publishWaiting(): Promise<void> {
  const { error } = await supabaseAdmin
    .from("field_cases")
    .update({ status: "published", ai_status: "none" })
    .match({ source: "rss", status: "draft", ai_status: "pending" })
    .not("naver_post_id", "is", null)
    .neq("title", "");
  if (error) throw new Error(error.message);
}

/** RSS에서 새 글을 찾아 공개 상태로 저장하고, 결과를 수집 기록에 남긴다. 여러 번 실행해도 같은 글은 한 번만 들어간다. */
export async function runSync(trigger: "manual" | "cron"): Promise<SyncResult> {
  const result: SyncResult = { runId: null, ok: false, found: 0, added: 0, duplicates: 0, failed: 0, error: null };
  try {
    const res = await fetch(RSS_URL, { headers: { "User-Agent": "Mozilla/5.0 (compatible; HappyPlumbingBot/1.0)" } });
    if (!res.ok) throw new Error(`네이버 RSS를 읽지 못했습니다 (응답 ${res.status}).`);
    const posts = parseRss(await res.text());
    if (posts.length === 0) throw new Error("네이버 RSS에 글이 없습니다. 주소나 형식이 바뀌었을 수 있습니다.");
    result.found = posts.length;

    const ids = posts.map((p) => p.postId).filter(Boolean);
    const existing = await supabaseAdmin.from("field_cases").select("naver_post_id").in("naver_post_id", ids);
    if (existing.error) throw new Error(existing.error.message);
    const known = existing.data.map((r) => r.naver_post_id).filter((id): id is string => id !== null);
    const { fresh, duplicates, failed } = classifyPosts(posts, known);
    result.duplicates = duplicates;
    result.failed = failed;
    if (failed > 0) {
      // 원문 제목이나 주소가 없는 글은 저장·공개하지 않고 수집 기록에 이유를 남긴다.
      const names = posts.filter((p) => !hasSource(p)).map((p) => p.title || p.link || "제목·주소 없음");
      result.error = `원문 제목이나 주소를 읽을 수 없어 저장하지 않은 글 ${failed}건: ${names.join(", ")}`.slice(0, 500);
    }

    if (fresh.length > 0) {
      const today = kstDate(new Date().toISOString()) ?? "";
      const inserted = await supabaseAdmin
        .from("field_cases")
        .upsert(fresh.map((p) => postToCase(p, today)), { onConflict: "naver_post_id", ignoreDuplicates: true })
        .select("id");
      if (inserted.error) throw new Error(inserted.error.message);
      result.added = inserted.data.length;
      result.duplicates += fresh.length - result.added;
    }
    await publishWaiting();
    result.ok = true;
  } catch (e) {
    console.error("[case-sync] sync failed:", e);
    result.error = short(e);
  }
  const run = await supabaseAdmin
    .from("sync_runs")
    .insert({
      trigger,
      ok: result.ok,
      found: result.found,
      added: result.added,
      duplicates: result.duplicates,
      failed: result.failed,
      error: result.error,
    })
    .select("id")
    .single();
  if (run.error) console.error("[case-sync] could not record run:", run.error.message);
  result.runId = run.data?.id ?? null;
  return result;
}
