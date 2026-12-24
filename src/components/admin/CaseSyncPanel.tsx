import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useRef, useState } from "react";
import { RefreshCw, Sparkles, Square } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { convertNextCase, syncNaverPosts } from "@/lib/case-sync.functions";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";

type CaseRow = Database["public"]["Tables"]["field_cases"]["Row"];

// GitHub Pages에는 서버가 없어 수집·AI 변환을 실행할 수 없다.
const STATIC_SITE = import.meta.env["VITE_STATIC_SITE"] === "true";
const RUNS_KEY = ["admin-sync-runs"] as const;
const SETTINGS_KEY = ["admin-site-settings"] as const;

const when = (iso: string) =>
  new Date(iso).toLocaleString("ko-KR", { month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" });

export function CaseSyncPanel({ cases, onChanged }: { cases: CaseRow[]; onChanged: () => Promise<void> }) {
  const queryClient = useQueryClient();
  const sync = useServerFn(syncNaverPosts);
  const convert = useServerFn(convertNextCase);

  const runs = useQuery({
    queryKey: RUNS_KEY,
    queryFn: async () => {
      const { data, error } = await supabase.from("sync_runs").select("*").order("started_at", { ascending: false }).limit(5);
      if (error) throw new Error(error.message);
      return data;
    },
  });
  const settings = useQuery({
    queryKey: SETTINGS_KEY,
    queryFn: async () => {
      const { data, error } = await supabase.from("site_settings").select("cases_only").single();
      if (error) throw new Error(error.message);
      return data;
    },
  });

  const [notice, setNotice] = useState<string | null>(null);
  const [converting, setConverting] = useState(false);
  const stopRequested = useRef(false);

  const collected = cases.filter((c) => c.source === "rss");
  const pending = collected.filter((c) => c.ai_status === "pending" && c.status === "draft").length;
  const failed = collected.filter((c) => c.ai_status === "failed").length;
  const handled = collected.length - pending;
  const published = cases.filter((c) => c.status === "published").length;

  const collect = useMutation({
    mutationFn: () => sync(),
    onSuccess: async (r) => {
      setNotice(
        r.ok
          ? `네이버 글 ${r.found}건 확인: 새로 추가 ${r.added}건, 중복 ${r.duplicates}건, 실패 ${r.failed}건`
          : `수집하지 못했습니다: ${r.error ?? "알 수 없는 오류"}`,
      );
      await queryClient.invalidateQueries({ queryKey: RUNS_KEY });
      await onChanged();
    },
    onError: () => setNotice("수집하지 못했습니다. 잠시 후 다시 시도해 주세요."),
  });

  async function convertAll() {
    stopRequested.current = false;
    setConverting(true);
    setNotice(null);
    try {
      // 한 번에 한 건씩 차례로 처리한다. 중간에 멈추거나 창을 닫아도 남은 글은 대기 상태로 남는다.
      for (;;) {
        const r = await convert();
        await onChanged();
        if (r.stop) {
          setNotice(r.stop);
          break;
        }
        if (r.remaining === 0) {
          setNotice("AI 변환을 마쳤습니다. 변환된 사례는 자동으로 공개되었습니다.");
          break;
        }
        if (stopRequested.current) {
          setNotice(`AI 변환을 멈췄습니다. 남은 ${r.remaining}건은 나중에 이어서 진행할 수 있습니다.`);
          break;
        }
      }
    } catch {
      setNotice("AI 변환 중 문제가 생겼습니다. 다시 시작하면 남은 글부터 이어서 진행합니다.");
    } finally {
      setConverting(false);
    }
  }

  const retryFailed = useMutation({
    mutationFn: async () => {
      const { error } = await supabase
        .from("field_cases")
        .update({ ai_status: "pending", ai_error: null })
        .eq("ai_status", "failed")
        .eq("status", "draft");
      if (error) throw new Error(error.message);
    },
    onSuccess: onChanged,
    onError: () => setNotice("다시 시도 목록에 넣지 못했습니다."),
  });

  const setCasesOnly = useMutation({
    mutationFn: async (value: boolean) => {
      const { error } = await supabase
        .from("site_settings")
        .update({ cases_only: value, updated_at: new Date().toISOString() })
        .eq("id", true);
      if (error) throw new Error(error.message);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: SETTINGS_KEY });
      await queryClient.invalidateQueries({ queryKey: ["blog-rss"] });
    },
    onError: () => setNotice("설정을 바꾸지 못했습니다. 잠시 후 다시 시도해 주세요."),
  });

  function toggleCasesOnly(value: boolean) {
    if (
      value &&
      !window.confirm(
        `홈페이지에 공개 상태 시공사례 ${published}건만 표시하고, 네이버 블로그 글은 직접 표시하지 않습니다. 계속할까요?`,
      )
    )
      return;
    setCasesOnly.mutate(value);
  }

  const last = runs.data?.[0];

  return (
    <section className="mt-6 p-5 rounded-xl border border-border bg-card space-y-5">
      <div>
        <h2 className="text-lg font-bold">네이버 블로그 수집</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          매시간 네이버 RSS에서 새 글을 확인해 저장하고, AI가 원문에 있는 내용만으로 정리한 뒤 자동으로 공개합니다. 같은
          글은 글번호로 구분해 한 번만 저장되며, 저장된 사례는 개수 제한 없이 계속 쌓입니다. 원문 제목이나 주소가 없는
          글, AI 변환에 실패한 글은 공개하지 않습니다.
        </p>
        <p className="mt-2 text-sm text-muted-foreground">
          네이버 RSS는 최근 50건의 본문 앞부분과 사진 1장만 제공합니다. 그보다 오래된 과거 글(약 1,866건)은 RSS에 들어
          있지 않아 가져오지 못했으며, 네이버가 블로그 페이지 자동 수집을 금지하고 있어 다른 방법으로도 가져오지
          않았습니다.
        </p>
      </div>

      {STATIC_SITE ? (
        <p className="text-sm text-muted-foreground">수집과 AI 변환은 Lovable 주소의 관리자 화면에서 실행할 수 있습니다.</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => collect.mutate()} disabled={collect.isPending || converting}>
            <RefreshCw className="w-4 h-4" /> {collect.isPending ? "가져오는 중…" : "네이버 글 가져오기"}
          </Button>
          {converting ? (
            <Button variant="outline" onClick={() => (stopRequested.current = true)}>
              <Square className="w-4 h-4" /> 변환 멈추기
            </Button>
          ) : (
            <Button variant="outline" onClick={convertAll} disabled={pending === 0 || collect.isPending}>
              <Sparkles className="w-4 h-4" /> AI 변환 시작 ({pending}건 대기)
            </Button>
          )}
          {failed > 0 && !converting && (
            <Button variant="outline" onClick={() => retryFailed.mutate()} disabled={retryFailed.isPending}>
              실패 {failed}건 다시 시도
            </Button>
          )}
        </div>
      )}

      {collected.length > 0 && (
        <div>
          <div className="flex items-center justify-between text-sm">
            <span className="font-semibold">AI 변환 진행률</span>
            <span className="text-muted-foreground">
              {handled} / {collected.length}건{failed > 0 ? ` (실패 ${failed}건)` : ""}
            </span>
          </div>
          <Progress className="mt-2" value={(handled / collected.length) * 100} aria-label="AI 변환 진행률" />
        </div>
      )}

      {notice && (
        <p role="status" className="text-sm font-medium">
          {notice}
        </p>
      )}

      <div>
        <h3 className="text-sm font-semibold">최근 수집 기록</h3>
        {runs.isError && <p className="mt-2 text-sm text-destructive">수집 기록을 불러오지 못했습니다.</p>}
        {runs.data?.length === 0 && <p className="mt-2 text-sm text-muted-foreground">아직 수집한 적이 없습니다.</p>}
        {last && !last.ok && (
          <p role="alert" className="mt-2 text-sm text-destructive">
            마지막 수집이 실패했습니다: {last.error ?? "알 수 없는 오류"}
          </p>
        )}
        {last?.ok && last.error && (
          <p role="alert" className="mt-2 text-sm text-destructive">
            {last.error}
          </p>
        )}
        <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
          {runs.data?.map((r) => (
            <li key={r.id}>
              {when(r.started_at)} · {r.trigger === "cron" ? "자동" : "수동"} ·{" "}
              {r.ok ? `확인 ${r.found} / 추가 ${r.added} / 중복 ${r.duplicates} / 실패 ${r.failed}${r.converted ? ` / AI 변환 ${r.converted}` : ""}` : "오류"}
            </li>
          ))}
        </ul>
      </div>

      <div className="pt-4 border-t border-border text-sm text-muted-foreground space-y-1">
        <h3 className="text-sm font-semibold text-foreground">자료가 저장되는 곳</h3>
        <p>시공사례와 사진, 관리자 계정은 Lovable Cloud 데이터베이스 한 곳에 저장됩니다. Lovable 주소와 GitHub 홈페이지가 같은 데이터베이스를 읽습니다.</p>
        <p>홈페이지 화면(코드)은 Lovable에서 수정하면 연결된 GitHub 저장소로 자동 전달되고, GitHub이 happyseolbi.github.io에 다시 배포합니다.</p>
        <p>새 사례는 GitHub 홈페이지 목록에 바로 나타나며, 검색엔진용 개별 페이지와 사이트맵은 6시간마다 다시 만들어집니다.</p>
      </div>

      <div className="pt-4 border-t border-border grid grid-cols-[minmax(0,1fr)_auto] gap-4 items-center">
        <div className="min-w-0">
          <Label htmlFor="cases-only" className="font-semibold">
            홈페이지에 승인된 시공사례만 표시
          </Label>
          <p className="mt-1 text-sm text-muted-foreground">
            켜면 저장된 공개 사례({published}건)만 보여 줍니다. 끄면 네이버 블로그 글과 공개 사례를 함께 보여 줍니다. AI 변환
            대기 글이 모두 처리되면 자동으로 켜집니다.
          </p>
        </div>
        <Switch
          id="cases-only"
          checked={settings.data?.cases_only === true}
          disabled={!settings.data || setCasesOnly.isPending}
          onCheckedChange={toggleCasesOnly}
        />
      </div>
    </section>
  );
}
