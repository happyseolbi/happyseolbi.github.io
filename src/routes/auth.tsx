import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "관리자 로그인 | 행복한설비" },
      { name: "description", content: "행복한설비 관리자 로그인 화면입니다." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AuthPage,
});

type Mode = "signin" | "signup" | "forgot";

const TITLES: Record<Mode, string> = {
  signin: "관리자 로그인",
  signup: "관리자 계정 만들기",
  forgot: "비밀번호 재설정",
};

function AuthPage() {
  const navigate = useNavigate();
  const [mode, setMode] = useState<Mode>("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // 이미 로그인한 상태(메일 인증 링크로 돌아온 경우 포함)면 관리자 화면으로 보낸다.
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) void navigate({ to: "/admin/cases", replace: true });
    });
  }, [navigate]);

  const switchMode = (next: Mode) => {
    setMode(next);
    setError(null);
    setNotice(null);
  };

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      if (mode === "signin") {
        const { error: err } = await supabase.auth.signInWithPassword({ email, password });
        if (err) {
          setError(
            err.message.includes("Email not confirmed")
              ? "메일 인증이 아직 끝나지 않았습니다. 받은 메일의 인증 링크를 눌러 주세요."
              : "이메일 또는 비밀번호가 맞지 않습니다.",
          );
          return;
        }
        await navigate({ to: "/admin/cases", replace: true });
      } else if (mode === "signup") {
        const { data, error: err } = await supabase.auth.signUp({
          email,
          password,
          options: { emailRedirectTo: `${window.location.origin}/auth` },
        });
        if (err) {
          setError("계정을 만들지 못했습니다. 이메일과 비밀번호(8자 이상)를 확인해 주세요.");
          return;
        }
        if (data.session) await navigate({ to: "/admin/cases", replace: true });
        else setNotice("인증 메일을 보냈습니다. 메일의 링크를 누른 뒤 로그인해 주세요.");
      } else {
        const { error: err } = await supabase.auth.resetPasswordForEmail(email, {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (err) {
          setError("메일을 보내지 못했습니다. 잠시 후 다시 시도해 주세요.");
          return;
        }
        setNotice("비밀번호 재설정 메일을 보냈습니다. 메일의 링크를 눌러 주세요.");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-md mx-auto px-4 py-12 md:py-20">
      <h1 className="text-2xl md:text-3xl font-bold">{TITLES[mode]}</h1>
      <p className="mt-2 text-sm text-muted-foreground">시공사례를 등록·수정하려면 관리자 계정으로 로그인하세요.</p>

      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        <div className="space-y-1.5">
          <Label htmlFor="auth-email">이메일</Label>
          <Input
            id="auth-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        {mode !== "forgot" && (
          <div className="space-y-1.5">
            <Label htmlFor="auth-password">비밀번호</Label>
            <Input
              id="auth-password"
              type="password"
              autoComplete={mode === "signup" ? "new-password" : "current-password"}
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>
        )}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        {notice && (
          <p role="status" className="text-sm text-primary">
            {notice}
          </p>
        )}
        <Button type="submit" className="w-full" disabled={busy}>
          {mode === "signin" ? "로그인" : mode === "signup" ? "계정 만들기" : "재설정 메일 보내기"}
        </Button>
      </form>

      <div className="mt-6 flex flex-wrap gap-x-4 gap-y-2 text-sm">
        {mode !== "signin" && (
          <button type="button" className="text-primary font-semibold" onClick={() => switchMode("signin")}>
            로그인으로 돌아가기
          </button>
        )}
        {mode === "signin" && (
          <>
            <button type="button" className="text-primary font-semibold" onClick={() => switchMode("signup")}>
              처음이신가요? 계정 만들기
            </button>
            <button type="button" className="text-muted-foreground" onClick={() => switchMode("forgot")}>
              비밀번호를 잊으셨나요?
            </button>
          </>
        )}
      </div>
    </div>
  );
}
