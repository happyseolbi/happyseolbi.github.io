import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
import { convertNext, recordConverted, runSync, showCasesOnlyWhenReady } from "@/lib/case-sync.server";

// 매시간 실행: 네이버 RSS 신규 글을 저장하고, 대기 중인 글을 AI로 정리해 공개한다.
const MAX_CONVERSIONS = 4;
const TIME_BUDGET_MS = 20_000;
export const Route = createFileRoute("/api/public/jobs/sync-cases")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request);
        if (authFailure) return authFailure;

        const run = await runSync("cron");
        let converted = 0;
        try {
          const startedAt = Date.now();
          for (let i = 0; i < MAX_CONVERSIONS && Date.now() - startedAt < TIME_BUDGET_MS; i += 1) {
            const result = await convertNext();
            if (result.converted) converted += 1;
            if (result.stop || result.remaining === 0) break;
          }
          await showCasesOnlyWhenReady();
        } catch (error) {
          console.error("[case-sync] scheduled conversion failed:", error);
        }
        if (run.runId && converted > 0) await recordConverted(run.runId, converted);
        return Response.json({ ok: run.ok, added: run.added, converted });
      },
    },
  },
});
