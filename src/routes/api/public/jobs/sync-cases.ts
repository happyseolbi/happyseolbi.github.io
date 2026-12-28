import { createFileRoute } from "@tanstack/react-router";
import { authenticateCronRequest } from "@/integrations/supabase/cron-auth";
import { runSync } from "@/lib/case-sync.server";

// 매시간 실행: 네이버 RSS 신규 글을 RSS 내용 그대로 저장해 바로 공개한다.
export const Route = createFileRoute("/api/public/jobs/sync-cases")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const authFailure = await authenticateCronRequest(request);
        if (authFailure) return authFailure;

        const run = await runSync("cron");
        return Response.json({ ok: run.ok, added: run.added });
      },
    },
  },
});
