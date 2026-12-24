import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";
import { convertNext, runSync, showCasesOnlyWhenReady } from "./case-sync.server";

/** 로그인만으로는 부족하다: 관리자 역할이 있어야 수집·변환을 실행할 수 있다. */
async function assertAdmin(supabase: SupabaseClient<Database>, userId: string) {
  const { data, error } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (error || data !== true) throw new Error("Forbidden: admin only");
}

/** 네이버 RSS에서 새 글을 지금 가져온다. */
export const syncNaverPosts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    return runSync("manual");
  });

/** 변환 대기 사례 한 건을 AI로 정리한다. 화면이 남은 건수가 0이 될 때까지 차례로 부른다. */
export const convertNextCase = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    await assertAdmin(context.supabase, context.userId);
    const result = await convertNext();
    if (result.remaining === 0 && !result.stop) await showCasesOnlyWhenReady();
    return result;
  });
