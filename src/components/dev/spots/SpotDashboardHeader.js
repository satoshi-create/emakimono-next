import { useMemo } from "react";
import { computeWorksLocaleStats } from "@/hooks/dev/useDevSpots";

const statCardClass =
  "rounded border border-slate-200 bg-slate-50 px-3 py-2.5";
const statLabelClass = "text-[11px] font-medium text-slate-500";
const statValueClass = "mt-0.5 text-xl font-bold text-slate-800";

const filterButtonBase =
  "rounded border px-2.5 py-1 text-xs font-medium transition-colors";
const filterButtonActive =
  "border-blue-600 bg-blue-600 text-white";
const filterButtonIdle =
  "border-slate-300 bg-white text-slate-600 hover:bg-slate-50";

export function SpotDashboardHeader({
  summary,
  works,
  filters,
  workTypes = [],
  error = "",
  loading = false,
}) {
  const localeStats = useMemo(() => computeWorksLocaleStats(works), [works]);

  const registrationOptions = [
    { value: "all", label: "すべて" },
    { value: "registered", label: "スポット登録済み" },
    { value: "unregistered", label: "未登録" },
  ];

  return (
    <section className="mb-4 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className={statCardClass}>
          <p className={statLabelClass}>作品数</p>
          <p className={statValueClass}>{summary?.totalWorks ?? works.length}</p>
        </div>
        <div className={statCardClass}>
          <p className={statLabelClass}>スライス数</p>
          <p className={statValueClass}>{summary?.totalSlices ?? 0}</p>
        </div>
        <div className={statCardClass}>
          <p className={statLabelClass}>スポット数</p>
          <p className={statValueClass}>{summary?.totalSpots ?? 0}</p>
        </div>
        <div className={statCardClass}>
          <p className={statLabelClass}>6言語入力率</p>
          <p className={statValueClass}>{localeStats.percent}%</p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <label className="flex items-center gap-1.5 text-xs text-slate-600">
          <span>作品種別</span>
          <select
            value={filters.typeFilter}
            onChange={(event) => filters.setTypeFilter(event.target.value)}
            className="rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800 outline-none focus:border-blue-500"
          >
            <option value="all">すべての種別</option>
            {workTypes.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </label>

        <div className="inline-flex overflow-hidden rounded border border-slate-300 bg-white">
          {registrationOptions.map((option) => {
            const active = filters.registrationFilter === option.value;
            return (
              <button
                key={option.value}
                type="button"
                onClick={() => filters.setRegistrationFilter(option.value)}
                className={`${filterButtonBase} ${
                  active ? filterButtonActive : filterButtonIdle
                } ${option.value !== "all" ? "border-l" : ""}`}
              >
                {option.label}
              </button>
            );
          })}
        </div>

        <div className="min-w-[200px] flex-1">
          <input
            type="search"
            value={filters.searchQuery}
            onChange={(event) => filters.setSearchQuery(event.target.value)}
            placeholder="作品名・スラッグ・種別で検索"
            className="w-full rounded border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-800 outline-none focus:border-blue-500"
          />
        </div>

        {loading && (
          <span className="text-xs text-slate-500">読み込み中…</span>
        )}
      </div>

      {error && (
        <p className="mt-3 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
    </section>
  );
}
