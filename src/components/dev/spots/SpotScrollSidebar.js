import { useMemo } from "react";
import { computeWorkLocaleStats } from "@/hooks/dev/useDevSpots";

export function SpotScrollSidebar({
  works = [],
  selectedSlug = "",
  onSelect,
  loading = false,
}) {
  const rows = useMemo(
    () =>
      works.map((work) => ({
        work,
        stats: computeWorkLocaleStats(work),
      })),
    [works]
  );

  return (
    <aside className="flex min-h-[240px] flex-col rounded-lg border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-200 px-3 py-2.5">
        <h2 className="text-sm font-bold text-slate-800">作品一覧</h2>
        <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
          {works.length}件
        </span>
      </div>

      {loading ? (
        <p className="px-3 py-6 text-center text-xs text-slate-500">
          読み込み中…
        </p>
      ) : rows.length === 0 ? (
        <p className="px-3 py-6 text-center text-xs text-slate-500">
          条件に一致する作品がありません。
        </p>
      ) : (
        <div className="max-h-[70vh] overflow-y-auto p-2">
          <ul className="flex flex-col gap-1.5">
            {rows.map(({ work, stats }) => {
              const active = work.slug === selectedSlug;
              return (
                <li key={work.slug || work.fileSlug}>
                  <button
                    type="button"
                    onClick={() => onSelect?.(work.slug)}
                    className={`w-full rounded border px-2.5 py-2 text-left transition-colors ${
                      active
                        ? "border-blue-500 bg-blue-50"
                        : "border-transparent bg-white hover:border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-800">
                          {work.title || work.titleen || work.slug}
                        </p>
                        <p className="truncate text-[11px] text-slate-500">
                          {work.titleen || work.slug}
                          {work.typeen ? ` · ${work.typeen}` : ""}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          work.spotCount > 0
                            ? "bg-blue-100 text-blue-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        スポット {work.spotCount}
                      </span>
                    </div>

                    <div className="mt-2 flex items-center gap-2">
                      <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full ${
                            stats.percent === 100 ? "bg-emerald-500" : "bg-blue-400"
                          }`}
                          style={{ width: `${stats.percent}%` }}
                        />
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-medium ${
                          stats.completeLocales === 6
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                        title={`6言語の名称入力: ${stats.filled} / ${stats.total}`}
                      >
                        6言語 {stats.completeLocales}/6 · {stats.percent}%
                      </span>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </aside>
  );
}
