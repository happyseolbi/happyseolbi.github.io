import type { QA } from "@/lib/geo-qa";

export function QASection({ items, note }: { items: QA[]; note?: string }) {
  if (!items.length) return null;
  return (
    <section className="mt-8" aria-label="질문과 답변">
      <h2 className="text-lg md:text-xl font-bold">현장 질문과 답변</h2>
      <dl className="mt-3 divide-y divide-border rounded-xl border border-border bg-card">
        {items.map((it) => (
          <div key={it.q} className="px-4 py-3">
            <dt className="font-semibold text-sm break-keep">Q. {it.q}</dt>
            <dd className="mt-1 text-sm text-foreground/90 break-keep">A. {it.a}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-xs text-muted-foreground">{note ?? "블로그 원문에서 확인된 내용만 정리했습니다."}</p>
    </section>
  );
}
