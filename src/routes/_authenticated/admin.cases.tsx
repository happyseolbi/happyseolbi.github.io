import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRef, useState, type FormEvent } from "react";
import { Eye, ImageIcon, LogOut, Pencil, Plus, Trash2, X } from "lucide-react";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import { caseImages, MAX_EXTRA_IMAGES, unusedImages } from "@/lib/case-images";
import { CaseImageError, removeCaseImages, uploadCaseImage } from "@/lib/case-images.upload";
import { STATUS_LABEL, type CaseStatus } from "@/lib/case-sync";
import { CaseSyncPanel } from "@/components/admin/CaseSyncPanel";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { BUILDING_TYPES, REGION_DEFS, SERVICE_DEFS } from "@/lib/seo-taxonomy";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

type CaseRow = Database["public"]["Tables"]["field_cases"]["Row"];

export const Route = createFileRoute("/_authenticated/admin/cases")({
  head: () => ({
    meta: [
      { title: "시공사례 관리 | 행복한설비" },
      { name: "description", content: "행복한설비 관리자용 시공사례 등록·수정·삭제 화면입니다." },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: AdminCases,
});

const CASES_KEY = ["admin-field-cases"] as const;
const PAGE = 500;

async function listCases(): Promise<CaseRow[]> {
  const rows: CaseRow[] = [];
  for (;;) {
    const { data, error } = await supabase
      .from("field_cases")
      .select("*")
      .order("work_date", { ascending: false })
      .order("id")
      .range(rows.length, rows.length + PAGE - 1);
    if (error) throw new Error(error.message);
    rows.push(...data);
    if (data.length < PAGE) return rows;
  }
}

const httpUrl = z
  .string()
  .trim()
  .max(1000, "주소가 너무 깁니다.")
  .refine((v) => v === "" || /^https?:\/\/\S+$/i.test(v), "http:// 또는 https:// 로 시작하는 주소를 입력해 주세요.");

const formSchema = z.object({
  title: z.string().trim().min(1, "제목을 입력해 주세요.").max(200, "제목은 200자까지 입력할 수 있습니다."),
  region: z.string().trim().max(50),
  work_type: z.string().trim().max(50),
  building_type: z.string().trim().max(50),
  work_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "시공 날짜를 선택해 주세요."),
  image_url: httpUrl,
  image_urls: z.array(httpUrl).max(MAX_EXTRA_IMAGES, `추가 사진은 ${MAX_EXTRA_IMAGES}장까지 올릴 수 있습니다.`),
  content: z.string().trim().max(20000, "시공 내용은 20,000자까지 입력할 수 있습니다."),
  dong: z.string().trim().max(50),
  symptom: z.string().trim().max(2000),
  cause: z.string().trim().max(2000),
  method: z.string().trim().max(2000),
  materials: z.string().trim().max(2000),
  status: z.enum(["draft", "reviewed", "published"]),
  naver_url: httpUrl,
});

type FormValues = z.infer<typeof formSchema>;

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

const emptyForm = (): FormValues => ({
  title: "",
  region: "",
  work_type: "",
  building_type: "",
  work_date: today(),
  image_url: "",
  image_urls: [],
  content: "",
  naver_url: "",
  dong: "",
  symptom: "",
  cause: "",
  method: "",
  materials: "",
  status: "published",
});

const STATUSES: CaseStatus[] = ["draft", "reviewed", "published"];
const asStatus = (v: string): CaseStatus => (STATUSES.find((x) => x === v) ?? "draft");

const toForm = (c: CaseRow): FormValues => ({
  title: c.title,
  region: c.region ?? "",
  work_type: c.work_type ?? "",
  building_type: c.building_type ?? "",
  work_date: c.work_date,
  image_url: c.image_url ?? "",
  image_urls: c.image_urls,
  content: c.content,
  naver_url: c.naver_url ?? "",
  dong: c.dong ?? "",
  symptom: c.symptom ?? "",
  cause: c.cause ?? "",
  method: c.method ?? "",
  materials: c.materials ?? "",
  status: asStatus(c.status),
});

const toRow = (v: FormValues) => ({
  title: v.title,
  region: v.region || null,
  work_type: v.work_type || null,
  building_type: v.building_type || null,
  work_date: v.work_date,
  image_url: v.image_url || null,
  image_urls: v.image_urls,
  content: v.content,
  naver_url: v.naver_url || null,
  dong: v.dong || null,
  symptom: v.symptom || null,
  cause: v.cause || null,
  method: v.method || null,
  materials: v.materials || null,
  status: v.status,
});

function AdminCases() {
  const { user } = Route.useRouteContext();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const admin = useQuery({
    queryKey: ["is-admin", user.id],
    queryFn: async () => {
      const { data, error } = await supabase.rpc("has_role", { _user_id: user.id, _role: "admin" });
      if (error) throw new Error(error.message);
      return data === true;
    },
  });
  const cases = useQuery({ queryKey: CASES_KEY, queryFn: listCases, enabled: admin.data === true });

  const [editingId, setEditingId] = useState<string | null>(null);
  const [filter, setFilter] = useState<CaseStatus | "all">("all");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [form, setForm] = useState<FormValues>(emptyForm);
  const [formOpen, setFormOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(0);
  // 방금 올린 사진은 내 컴퓨터의 파일로 바로 미리 보여 준다.
  const [previews, setPreviews] = useState<Record<string, string>>({});
  // 수정 전 사진과 이번에 올린 사진. 저장·취소 때 안 쓰는 파일을 저장소에서 지운다.
  const savedImages = useRef<string[]>([]);
  const sessionUploads = useRef<string[]>([]);

  function resetImages(saved: string[]) {
    Object.values(previews).forEach((u) => URL.revokeObjectURL(u));
    setPreviews({});
    savedImages.current = saved;
    sessionUploads.current = [];
  }

  /** 저장하지 않고 닫을 때: 이번에 올린 사진을 저장소에서 지운다. */
  function discardUploads() {
    void removeCaseImages(sessionUploads.current);
  }

  async function addFiles(files: File[], target: "main" | "extra") {
    if (files.length === 0) return;
    setFormError(null);
    let list = files;
    if (target === "extra") {
      const room = MAX_EXTRA_IMAGES - form.image_urls.length;
      if (files.length > room) setFormError(`추가 사진은 ${MAX_EXTRA_IMAGES}장까지 올릴 수 있습니다.`);
      list = files.slice(0, Math.max(0, room));
    }
    setUploading((n) => n + 1);
    try {
      for (const file of list) {
        const url = await uploadCaseImage(file);
        sessionUploads.current.push(url);
        setPreviews((p) => ({ ...p, [url]: URL.createObjectURL(file) }));
        setForm((f) => (target === "main" ? { ...f, image_url: url } : { ...f, image_urls: [...f.image_urls, url] }));
      }
    } catch (e) {
      setFormError(e instanceof CaseImageError ? e.message : "사진을 올리지 못했습니다. 잠시 후 다시 시도해 주세요.");
    } finally {
      setUploading((n) => n - 1);
    }
  }

  const pickFiles = (target: "main" | "extra") => (e: { target: HTMLInputElement }) => {
    const files = Array.from(e.target.files ?? []);
    e.target.value = "";
    void addFiles(files, target);
  };

  const refresh = async () => {
    await queryClient.invalidateQueries({ queryKey: CASES_KEY });
    // 홈페이지 시공현장 목록도 새로 읽는다.
    await queryClient.invalidateQueries({ queryKey: ["blog-rss"] });
  };

  const save = useMutation({
    mutationFn: async (values: FormValues) => {
      const row = toRow(values);
      // 관리자가 직접 고친 글은 AI 변환이 덮어쓰지 않도록 대기 목록에서 뺀다.
      const { error } = editingId
        ? await supabase.from("field_cases").update(row).eq("id", editingId)
        : await supabase.from("field_cases").insert(row);
      if (error) throw Object.assign(new Error(error.message), { code: error.code });
      if (editingId) {
        await supabase.from("field_cases").update({ ai_status: "none" }).eq("id", editingId).eq("ai_status", "pending");
      }
    },
    onSuccess: async (_data, values) => {
      void removeCaseImages(unusedImages([...savedImages.current, ...sessionUploads.current], caseImages(values)));
      resetImages([]);
      setFormOpen(false);
      setEditingId(null);
      setForm(emptyForm());
      await refresh();
    },
    onError: (e) =>
      setFormError(
        (e as { code?: string }).code === "23505"
          ? "같은 네이버 블로그 글이 이미 등록되어 있습니다."
          : "저장하지 못했습니다. 잠시 후 다시 시도해 주세요.",
      ),
  });

  const setStatus = useMutation({
    mutationFn: async ({ ids, status }: { ids: string[]; status: CaseStatus }) => {
      for (let i = 0; i < ids.length; i += 100) {
        const { error } = await supabase.from("field_cases").update({ status }).in("id", ids.slice(i, i + 100));
        if (error) throw new Error(error.message);
      }
    },
    onSuccess: async () => {
      setSelected(new Set());
      await refresh();
    },
  });

  const all = cases.data ?? [];
  const shown = filter === "all" ? all : all.filter((c) => c.status === filter);
  const selectedIds = shown.filter((c) => selected.has(c.id)).map((c) => c.id);
  const allSelected = shown.length > 0 && selectedIds.length === shown.length;
  const toggle = (id: string, on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  const remove = useMutation({
    mutationFn: async (c: CaseRow) => {
      const { error } = await supabase.from("field_cases").delete().eq("id", c.id);
      if (error) throw new Error(error.message);
      await removeCaseImages(caseImages(c));
    },
    onSuccess: refresh,
  });

  async function signOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    await navigate({ to: "/auth", replace: true });
  }

  function closeForm() {
    discardUploads();
    resetImages([]);
    setFormOpen(false);
  }

  function openNew() {
    discardUploads();
    resetImages([]);
    setEditingId(null);
    setForm(emptyForm());
    setFormError(null);
    setFormOpen(true);
  }

  function openEdit(c: CaseRow) {
    discardUploads();
    resetImages(caseImages(c));
    setEditingId(c.id);
    setForm(toForm(c));
    setFormError(null);
    setFormOpen(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const parsed = formSchema.safeParse(form);
    if (!parsed.success) {
      setFormError(parsed.error.issues[0]?.message ?? "입력 내용을 확인해 주세요.");
      return;
    }
    setFormError(null);
    save.mutate(parsed.data);
  }

  const set = (key: Exclude<keyof FormValues, "image_urls" | "status">) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  return (
    <div className="max-w-5xl mx-auto px-4 py-12 md:py-16">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl md:text-3xl font-bold">시공사례 관리</h1>
          <p className="mt-1 text-sm text-muted-foreground break-all">{user.email}</p>
        </div>
        <Button variant="outline" onClick={signOut}>
          <LogOut className="w-4 h-4" /> 로그아웃
        </Button>
      </div>

      {admin.isPending && <p className="mt-10 text-sm text-muted-foreground">권한을 확인하는 중입니다…</p>}
      {admin.isError && <p className="mt-10 text-sm text-destructive">권한을 확인하지 못했습니다. 새로 고침해 주세요.</p>}
      {admin.data === false && (
        <div className="mt-10 p-5 rounded-xl border border-border bg-card">
          <h2 className="font-bold">관리자 권한이 없습니다</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            이 계정은 시공사례를 관리할 수 없습니다. 관리자 이메일로 다시 로그인해 주세요.
          </p>
        </div>
      )}

      {admin.data === true && (
        <>
          <p className="mt-4 text-sm text-muted-foreground">
            여기에 저장한 시공사례는{" "}
            <Link to="/blog" className="text-primary font-semibold">
              시공 현장 모음
            </Link>
            과 홈 화면에 네이버 블로그 글과 함께 표시됩니다.
          </p>

          <CaseSyncPanel cases={all} onChanged={refresh} />

          {!formOpen && (
            <Button className="mt-6" onClick={openNew}>
              <Plus className="w-4 h-4" /> 새 시공사례 등록
            </Button>
          )}

          {formOpen && (
            <form onSubmit={onSubmit} className="mt-6 p-5 rounded-xl border border-border bg-card space-y-4">
              <h2 className="text-lg font-bold">{editingId ? "시공사례 수정" : "새 시공사례 등록"}</h2>
              <div className="space-y-1.5">
                <Label htmlFor="case-title">제목</Label>
                <Input id="case-title" required maxLength={200} value={form.title} onChange={set("title")} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="case-region">지역</Label>
                  <Input id="case-region" list="case-regions" maxLength={50} value={form.region} onChange={set("region")} placeholder="예: 안산" />
                  <datalist id="case-regions">
                    {REGION_DEFS.map((r) => (
                      <option key={r.slug} value={r.short} />
                    ))}
                  </datalist>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="case-dong">상세 지역(동네)</Label>
                  <Input id="case-dong" maxLength={50} value={form.dong} onChange={set("dong")} placeholder="예: 고잔동" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="case-work-type">작업 종류</Label>
                  <Input id="case-work-type" list="case-work-types" maxLength={50} value={form.work_type} onChange={set("work_type")} placeholder="예: 누수탐지" />
                  <datalist id="case-work-types">
                    {SERVICE_DEFS.map((s) => (
                      <option key={s.slug} value={s.name} />
                    ))}
                  </datalist>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="case-building-type">건물 종류</Label>
                  <Input id="case-building-type" list="case-building-types" maxLength={50} value={form.building_type} onChange={set("building_type")} placeholder="예: 상가" />
                  <datalist id="case-building-types">
                    {BUILDING_TYPES.map((b) => (
                      <option key={b} value={b} />
                    ))}
                  </datalist>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="case-work-date">시공 날짜</Label>
                  <Input id="case-work-date" type="date" required value={form.work_date} onChange={set("work_date")} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="case-image">대표 이미지</Label>
                {form.image_url && (
                  <div className="relative w-fit">
                    <img
                      src={previews[form.image_url] ?? form.image_url}
                      alt="대표 이미지 미리보기"
                      referrerPolicy="no-referrer"
                      className="h-40 w-auto max-w-full rounded-lg border border-border object-cover bg-muted"
                    />
                    <Button
                      type="button"
                      variant="destructive"
                      size="icon"
                      className="absolute top-1.5 right-1.5 h-7 w-7"
                      aria-label="대표 이미지 삭제"
                      onClick={() => setForm((f) => ({ ...f, image_url: "" }))}
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                )}
                <Input id="case-image" type="file" accept="image/jpeg,image/png,image/webp,image/gif" disabled={uploading > 0} onChange={pickFiles("main")} />
                <p className="text-xs text-muted-foreground">
                  {form.image_url ? "다른 파일을 선택하면 대표 이미지가 바뀝니다." : "컴퓨터에서 사진 파일을 선택해 주세요."}
                </p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="case-extra-images">
                  추가 시공 사진 ({form.image_urls.length}/{MAX_EXTRA_IMAGES})
                </Label>
                {form.image_urls.length > 0 && (
                  <ul className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                    {form.image_urls.map((url, i) => (
                      <li key={url} className="relative aspect-square rounded-lg overflow-hidden border border-border bg-muted">
                        <img src={previews[url] ?? url} alt={`추가 시공 사진 ${i + 1} 미리보기`} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                        <Button
                          type="button"
                          variant="destructive"
                          size="icon"
                          className="absolute top-1 right-1 h-7 w-7"
                          aria-label={`추가 시공 사진 ${i + 1} 삭제`}
                          onClick={() => setForm((f) => ({ ...f, image_urls: f.image_urls.filter((u) => u !== url) }))}
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                )}
                <Input
                  id="case-extra-images"
                  type="file"
                  multiple
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  disabled={uploading > 0 || form.image_urls.length >= MAX_EXTRA_IMAGES}
                  onChange={pickFiles("extra")}
                />
                <p className="text-xs text-muted-foreground">여러 장을 한 번에 선택할 수 있습니다. 한 장당 10MB 이하.</p>
              </div>
              {uploading > 0 && (
                <p role="status" className="text-sm text-muted-foreground">
                  사진을 올리는 중입니다…
                </p>
              )}
              <div className="space-y-1.5">
                <Label htmlFor="case-content">시공 내용</Label>
                <Textarea id="case-content" rows={8} maxLength={20000} value={form.content} onChange={set("content")} />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label htmlFor="case-symptom">주요 증상</Label>
                  <Textarea id="case-symptom" rows={2} maxLength={2000} value={form.symptom} onChange={set("symptom")} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="case-cause">문제 원인</Label>
                  <Textarea id="case-cause" rows={2} maxLength={2000} value={form.cause} onChange={set("cause")} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="case-method">작업 방법</Label>
                  <Textarea id="case-method" rows={2} maxLength={2000} value={form.method} onChange={set("method")} />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="case-materials">사용 자재</Label>
                  <Textarea id="case-materials" rows={2} maxLength={2000} value={form.materials} onChange={set("materials")} />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="case-status">상태</Label>
                <Select value={form.status} onValueChange={(v) => setForm((f) => ({ ...f, status: asStatus(v) }))}>
                  <SelectTrigger id="case-status" className="sm:w-60">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {STATUSES.map((st) => (
                      <SelectItem key={st} value={st}>
                        {STATUS_LABEL[st]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <p className="text-xs text-muted-foreground">공개 상태인 시공사례만 홈페이지에 표시됩니다.</p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="case-naver">네이버 블로그 URL</Label>
                <Input id="case-naver" type="url" inputMode="url" value={form.naver_url} onChange={set("naver_url")} placeholder="https://blog.naver.com/stind1212/..." />
              </div>
              {formError && (
                <p role="alert" className="text-sm text-destructive">
                  {formError}
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <Button type="submit" disabled={save.isPending || uploading > 0}>
                  {editingId ? "수정 내용 저장" : "등록"}
                </Button>
                <Button type="button" variant="outline" disabled={save.isPending || uploading > 0} onClick={closeForm}>
                  취소
                </Button>
              </div>
            </form>
          )}

          <section className="mt-10">
            <h2 className="text-lg font-bold">저장된 시공사례 {cases.data ? `(${cases.data.length}건)` : ""}</h2>
            {cases.isPending && <p className="mt-3 text-sm text-muted-foreground">불러오는 중입니다…</p>}
            {cases.isError && <p className="mt-3 text-sm text-destructive">목록을 불러오지 못했습니다. 새로 고침해 주세요.</p>}
            {cases.data?.length === 0 && (
              <p className="mt-3 text-sm text-muted-foreground">아직 저장된 시공사례가 없습니다. 첫 사례를 등록해 보세요.</p>
            )}
            {remove.isError && (
              <p role="alert" className="mt-3 text-sm text-destructive">
                삭제하지 못했습니다. 잠시 후 다시 시도해 주세요.
              </p>
            )}
            {all.length > 0 && (
              <>
                <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="상태별 보기">
                  {(["all", ...STATUSES] as const).map((f) => (
                    <Button key={f} size="sm" variant={filter === f ? "default" : "outline"} onClick={() => setFilter(f)}>
                      {f === "all" ? "전체" : STATUS_LABEL[f]} {f === "all" ? all.length : all.filter((c) => c.status === f).length}
                    </Button>
                  ))}
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-2 text-sm mr-2">
                    <Checkbox
                      checked={allSelected}
                      onCheckedChange={(on) => setSelected(on === true ? new Set(shown.map((c) => c.id)) : new Set())}
                      aria-label="보이는 사례 전체 선택"
                    />
                    전체 선택 ({selectedIds.length}건 선택)
                  </label>
                  <Button size="sm" disabled={selectedIds.length === 0 || setStatus.isPending} onClick={() => setStatus.mutate({ ids: selectedIds, status: "published" })}>
                    선택 승인(공개)
                  </Button>
                  <Button size="sm" variant="outline" disabled={selectedIds.length === 0 || setStatus.isPending} onClick={() => setStatus.mutate({ ids: selectedIds, status: "reviewed" })}>
                    검토완료로
                  </Button>
                  <Button size="sm" variant="outline" disabled={selectedIds.length === 0 || setStatus.isPending} onClick={() => setStatus.mutate({ ids: selectedIds, status: "draft" })}>
                    임시저장으로
                  </Button>
                </div>
                {setStatus.isError && (
                  <p role="alert" className="mt-3 text-sm text-destructive">
                    상태를 바꾸지 못했습니다. 잠시 후 다시 시도해 주세요.
                  </p>
                )}
              </>
            )}
            <ul className="mt-4 space-y-3">
              {shown.map((c) => (
                <li key={c.id} className="p-4 rounded-xl border border-border bg-card">
                  <div className="grid grid-cols-[auto_auto_minmax(0,1fr)] sm:grid-cols-[auto_auto_minmax(0,1fr)_auto] gap-3 sm:gap-4 items-center">
                    <Checkbox checked={selected.has(c.id)} onCheckedChange={(on) => toggle(c.id, on === true)} aria-label={`${c.title} 선택`} />
                    <div className="w-20 h-16 shrink-0 rounded-lg bg-muted overflow-hidden flex items-center justify-center">
                      {caseImages(c)[0] ? (
                        <img src={caseImages(c)[0]} alt="" referrerPolicy="no-referrer" loading="lazy" className="w-full h-full object-cover" />
                      ) : (
                        <ImageIcon className="w-6 h-6 text-muted-foreground/40" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="font-semibold truncate">{c.title}</div>
                      <div className="mt-1 text-xs text-muted-foreground">
                        {[c.work_date.replace(/-/g, "."), c.region, c.dong, c.work_type, c.building_type].filter(Boolean).join(" · ")}
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        <Badge variant={c.status === "published" ? "default" : "secondary"}>{STATUS_LABEL[asStatus(c.status)]}</Badge>
                        {c.source === "rss" && <Badge variant="outline">네이버 수집</Badge>}
                        {c.ai_status === "pending" && <Badge variant="outline">AI 변환 대기</Badge>}
                        {c.ai_status === "failed" && <Badge variant="destructive">AI 변환 실패</Badge>}
                      </div>
                    </div>
                    <div className="col-span-3 sm:col-span-1 flex flex-wrap gap-2">
                      <Button variant="outline" size="sm" onClick={() => setPreviewId(previewId === c.id ? null : c.id)} aria-expanded={previewId === c.id} aria-label={`${c.title} 미리보기`}>
                        <Eye className="w-4 h-4" /> 미리보기
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => openEdit(c)} aria-label={`${c.title} 수정`}>
                        <Pencil className="w-4 h-4" /> 수정
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={remove.isPending}
                        aria-label={`${c.title} 삭제`}
                        onClick={() => {
                          const note = c.source === "rss" ? "\n네이버에서 가져온 글은 다음 수집 때 임시저장으로 다시 들어올 수 있습니다. 홈페이지에서만 내리려면 임시저장 상태로 바꿔 주세요." : "";
                          if (window.confirm(`"${c.title}" 시공사례를 삭제할까요? 되돌릴 수 없습니다.${note}`)) remove.mutate(c);
                        }}
                      >
                        <Trash2 className="w-4 h-4" /> 삭제
                      </Button>
                    </div>
                  </div>
                  {previewId === c.id && (
                    <div className="mt-4 pt-4 border-t border-border space-y-3 text-sm">
                      {c.ai_error && <p className="text-destructive">AI 변환 실패 사유: {c.ai_error}</p>}
                      <dl className="grid gap-x-4 gap-y-2 sm:grid-cols-2">
                        {(
                          [
                            ["주요 증상", c.symptom],
                            ["문제 원인", c.cause],
                            ["작업 방법", c.method],
                            ["사용 자재", c.materials],
                          ] as const
                        ).map(([k, v]) => (
                          <div key={k}>
                            <dt className="text-xs text-muted-foreground">{k}</dt>
                            <dd className="break-keep">{v || "(원문에 없음)"}</dd>
                          </div>
                        ))}
                      </dl>
                      <div>
                        <div className="text-xs text-muted-foreground">시공 내용</div>
                        <p className="mt-1 whitespace-pre-line break-keep">{c.content || "(내용 없음)"}</p>
                      </div>
                      {c.source_text && (
                        <div>
                          <div className="text-xs text-muted-foreground">네이버 원문 요약 (RSS에서 받은 내용)</div>
                          <p className="mt-1 whitespace-pre-line break-keep text-muted-foreground">{c.source_text}</p>
                        </div>
                      )}
                      {caseImages(c).length > 1 && (
                        <ul className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                          {caseImages(c).map((url) => (
                            <li key={url} className="aspect-square rounded-lg overflow-hidden bg-muted border border-border">
                              <img src={url} alt="" referrerPolicy="no-referrer" loading="lazy" className="w-full h-full object-cover" />
                            </li>
                          ))}
                        </ul>
                      )}
                      {c.naver_url && (
                        <a href={c.naver_url} target="_blank" rel="noopener noreferrer" className="inline-block text-primary font-semibold">
                          네이버 원문 열기
                        </a>
                      )}
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </section>
        </>
      )}
    </div>
  );
}
