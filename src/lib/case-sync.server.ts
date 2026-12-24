// 네이버 RSS 신규 글 수집과 AI 시공사례 변환. 서버 전용 (서비스 권한으로 저장).
import { GatewayError, streamResponse } from "@lovable.dev/ai-gateway";
import { supabaseAdmin } from "@/integrations/supabase/client.server";
import { parseRss, RSS_URL } from "./blog-rss.parse";
import { canAutoPublish, classifyPosts, hasSource, kstDate, postToDraft } from "./case-sync";
import { BUILDING_TYPES, REGION_DEFS, SERVICE_DEFS } from "./seo-taxonomy";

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

/** RSS에서 새 글을 찾아 임시저장으로 넣고, 결과를 수집 기록에 남긴다. 여러 번 실행해도 같은 글은 한 번만 들어간다. */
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
        .upsert(fresh.map((p) => postToDraft(p, today)), { onConflict: "naver_post_id", ignoreDuplicates: true })
        .select("id");
      if (inserted.error) throw new Error(inserted.error.message);
      result.added = inserted.data.length;
      result.duplicates += fresh.length - result.added;
    }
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

export async function recordConverted(runId: string, converted: number): Promise<void> {
  const { error } = await supabaseAdmin.from("sync_runs").update({ converted }).eq("id", runId);
  if (error) console.error("[case-sync] could not record conversions:", error.message);
}

const nullable = { type: ["string", "null"] } as const;
const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["title", "region", "dong", "work_type", "building_type", "content", "symptom", "cause", "method", "materials"],
  properties: {
    title: { type: "string" },
    region: nullable,
    dong: nullable,
    work_type: nullable,
    building_type: nullable,
    content: { type: "string" },
    symptom: nullable,
    cause: nullable,
    method: nullable,
    materials: nullable,
  },
} as const;

type Extracted = {
  title: string;
  region: string | null;
  dong: string | null;
  work_type: string | null;
  building_type: string | null;
  content: string;
  symptom: string | null;
  cause: string | null;
  method: string | null;
  materials: string | null;
};

const INSTRUCTIONS = `당신은 설비업체 "행복한설비"의 네이버 블로그 글을 홈페이지 시공사례로 정리하는 편집자입니다.
규칙:
- 원문에 적힌 사실만 사용합니다. 원문에 없는 정보는 절대 지어내지 말고 해당 항목을 null로 둡니다.
- 원문은 블로그 글의 앞부분만 잘린 요약일 수 있습니다. 잘린 뒷부분을 추측해 채우지 않습니다.
- title: 지역·작업 내용이 드러나는 간결한 시공사례 제목. 원문 제목의 사실을 바꾸지 않습니다.
- region: 시·군 단위 지역. 가능하면 다음 중 하나: ${REGION_DEFS.map((r) => r.short).join(", ")}.
- dong: 동·읍·면 등 상세 지역.
- work_type: 대표 작업 종류. 가능하면 다음 중 하나: ${SERVICE_DEFS.map((s) => s.name).join(", ")}.
- building_type: 건물 종류. 가능하면 다음 중 하나: ${BUILDING_TYPES.join(", ")}.
- content: 인사말·홍보 문구·연락처를 빼고, 현장 상황과 작업 내용을 사실 그대로 정리한 2~5문장의 시공 내용.
- symptom: 주요 증상. cause: 문제 원인. method: 작업 방법. materials: 사용 자재. 원문에 명시된 경우에만 적습니다.
- 한국어로 작성합니다.`;

class ConversionRefused extends Error {}

async function extract(title: string, sourceText: string): Promise<Extracted> {
  const stream = await streamResponse({
    model: "openai/gpt-6-astra",
    instructions: INSTRUCTIONS,
    input: [{ role: "user", content: `원문 제목: ${title}\n\n원문 내용:\n${sourceText}` }],
    text: { format: { type: "json_schema", name: "field_case", schema: SCHEMA, strict: true } },
  });
  let json = "";
  for await (const event of stream) {
    if (event.type === "response.output_text.delta") json += event.delta;
    else if (event.type === "response.refusal.done") throw new ConversionRefused(event.refusal);
  }
  let parsed: Extracted;
  try {
    parsed = JSON.parse(json) as Extracted;
  } catch {
    throw new ConversionRefused("AI 응답을 읽을 수 없습니다.");
  }
  if (typeof parsed.title !== "string" || typeof parsed.content !== "string") {
    throw new ConversionRefused("AI 응답 형식이 올바르지 않습니다.");
  }
  return parsed;
}

export type ConvertResult = {
  /** 이번 호출로 변환된 사례 제목 */
  converted: string | null;
  /** 이번 사례가 변환에 실패해 "실패"로 표시됨 */
  failed: boolean;
  /** 남은 변환 대기 건수 */
  remaining: number;
  /** 값이 있으면 계속 진행하면 안 된다 (사용량 한도 등) */
  stop: string | null;
};

const clean = (v: string | null | undefined) => {
  const t = v?.trim();
  return t ? t.slice(0, 2000) : null;
};

function stopReason(e: GatewayError): string {
  if (e.code === "payment_required") return "AI 사용 크레딧이 부족합니다. 크레딧을 충전한 뒤 다시 시도해 주세요.";
  if (e.code === "rate_limited") return "AI 요청이 잠시 몰렸습니다. 조금 뒤에 다시 시도해 주세요.";
  return "AI 변환을 진행할 수 없습니다. 잠시 후 다시 시도해 주세요.";
}

async function pendingCount(): Promise<number> {
  const { count } = await supabaseAdmin
    .from("field_cases")
    .select("id", { count: "exact", head: true })
    .eq("ai_status", "pending")
    .eq("status", "draft");
  return count ?? 0;
}

/** 변환 대기 중인 임시저장 사례 한 건을 AI로 정리한다. 관리자가 이미 손댄 사례는 건드리지 않는다. */
export async function convertNext(): Promise<ConvertResult> {
  const next = await supabaseAdmin
    .from("field_cases")
    .select("id,title,content,source_text,region,dong,work_type,building_type,symptom,source,naver_url")
    .eq("ai_status", "pending")
    .eq("status", "draft")
    .order("work_date", { ascending: false })
    .order("id")
    .limit(1)
    .maybeSingle();
  if (next.error) throw new Error(next.error.message);
  const row = next.data;
  if (!row) return { converted: null, failed: false, remaining: 0, stop: null };

  const guard = (id: string) =>
    ({ id, ai_status: "pending", status: "draft" }) as const;

  let out: Extracted;
  try {
    out = await extract(row.title, row.source_text ?? row.content);
  } catch (e) {
    console.error("[case-sync] conversion failed:", e);
    // 결제·한도·연결 문제는 사례 탓이 아니므로 대기 상태로 두고 멈춘다.
    if (e instanceof GatewayError && e.code !== "request_rejected") {
      return { converted: null, failed: false, remaining: await pendingCount(), stop: stopReason(e) };
    }
    const reason = e instanceof ConversionRefused ? e.message : "AI가 이 글을 변환하지 못했습니다.";
    await supabaseAdmin.from("field_cases").update({ ai_status: "failed", ai_error: reason.slice(0, 500) }).match(guard(row.id));
    return { converted: null, failed: true, remaining: await pendingCount(), stop: null };
  }

  const title = clean(out.title)?.slice(0, 200) ?? row.title;
  const saved = await supabaseAdmin
    .from("field_cases")
    .update({
      title,
      content: clean(out.content) ?? row.content,
      region: clean(out.region)?.slice(0, 50) ?? row.region,
      dong: clean(out.dong)?.slice(0, 50) ?? row.dong,
      work_type: clean(out.work_type)?.slice(0, 50) ?? row.work_type,
      building_type: clean(out.building_type)?.slice(0, 50) ?? row.building_type,
      symptom: clean(out.symptom) ?? row.symptom,
      cause: clean(out.cause),
      method: clean(out.method),
      materials: clean(out.materials),
      ai_status: "done",
      ai_error: null,
      // 원문 제목·주소가 확인된 수집 글은 변환이 끝나면 바로 공개한다.
      status: canAutoPublish({ source: row.source, title, naver_url: row.naver_url }) ? "published" : "draft",
    })
    .match(guard(row.id));
  if (saved.error) throw new Error(saved.error.message);
  return { converted: title, failed: false, remaining: await pendingCount(), stop: null };
}

/**
 * 변환 대기 글이 하나도 남지 않고 공개 사례가 있으면, 홈페이지가 저장된 사례만 보여 주도록 전환한다.
 * 변환이 끝나기 전에 전환하면 홈페이지 사례가 한꺼번에 사라지므로 그때까지는 기다린다.
 */
export async function showCasesOnlyWhenReady(): Promise<boolean> {
  if ((await pendingCount()) > 0) return false;
  const published = await supabaseAdmin
    .from("field_cases")
    .select("id", { count: "exact", head: true })
    .eq("status", "published");
  if (published.error || !published.count) return false;
  const { data, error } = await supabaseAdmin
    .from("site_settings")
    .update({ cases_only: true, updated_at: new Date().toISOString() })
    .eq("id", true)
    .eq("cases_only", false)
    .select("id");
  if (error) console.error("[case-sync] could not switch to saved cases only:", error.message);
  return (data?.length ?? 0) > 0;
}
