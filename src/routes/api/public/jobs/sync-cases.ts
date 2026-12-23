import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
import { convertNext, recordConverted, runSync } from "@/lib/case-sync.server";

// 매시간 실행: 네이버 RSS 신규 글을 임시저장으로 넣고, 대기 중인 글 한 건을 AI로 정리한다.
export const Route = createFileRoute("/api/public/jobs/sync-cases")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request);
        if (authFailure) return authFailure;

        const run = await runSync("cron");
        let converted = 0;
        try {
          const result = await convertNext();
          if (result.converted) converted = 1;
        } catch (error) {
          console.error("[case-sync] scheduled conversion failed:", error);
        }
        if (run.runId && converted > 0) await recordConverted(run.runId, converted);
        return Response.json({ ok: run.ok, added: run.added, converted });
      },
    },
  },
});
