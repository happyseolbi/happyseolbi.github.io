import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "비밀번호 재설정 | 행복한설비" },
      { name: "description", content: "행복한설비 관리자 비밀번호 재설정 화면입니다." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: ResetPassword,
});

function ResetPassword() {
  const navigate = useNavigate();
  const [ready, setReady] = useState<"checking" | "ok" | "invalid">("checking");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // 메일의 재설정 링크로 들어오면 임시 로그인 상태가 된다. 그 상태일 때만 새 비밀번호를 받는다.
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => setReady(data.session ? "ok" : "invalid"));
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    const { error: err } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (err) {
      setError("비밀번호를 바꾸지 못했습니다. 8자 이상으로 다시 입력해 주세요.");
      return;
    }
    await navigate({ to: "/admin/cases", replace: true });
  }

  return (
    <div className="max-w-md mx-auto px-4 py-12 md:py-20">
      <h1 className="text-2xl md:text-3xl font-bold">새 비밀번호 설정</h1>
      {ready === "invalid" && (
        <p className="mt-4 text-sm text-muted-foreground">
          재설정 링크가 만료되었거나 올바르지 않습니다.{" "}
          <Link to="/auth" className="text-primary font-semibold">
            로그인 화면
          </Link>
          에서 다시 요청해 주세요.
        </p>
      )}
      {ready === "ok" && (
        <form onSubmit={onSubmit} className="mt-8 space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="new-password">새 비밀번호</Label>
            <Input
              id="new-password"
              type="password"
              autoComplete="new-password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <Button type="submit" className="w-full" disabled={busy}>
            비밀번호 저장
          </Button>
        </form>
      )}
    </div>
  );
}
