import { useMemo, useState } from "react";
import {
  SPOT_KIND_LABELS,
  SPOT_KIND_OPTIONS,
  SPOT_LOCALE_DEFS,
  validateSpotsImportArray,
} from "@/hooks/dev/useDevSpots";

const inputClass =
  "w-full rounded border border-slate-300 bg-white px-2 py-1 text-sm text-slate-800 outline-none focus:border-blue-500";
const labelClass = "flex flex-col gap-0.5 text-[11px] font-medium text-slate-600";
const cardClass = "rounded-lg border border-slate-200 bg-white p-4 shadow-sm";

function buildSpotsJsonExport(drafts) {
  const exportSpots = drafts
    .filter(
      (spot) =>
        spot.scope !== "panorama" &&
        spot.sliceIndex !== null &&
        spot.sliceIndex !== "" &&
        Number.isInteger(Number(spot.sliceIndex))
    )
    .map((spot) => {
      const item = {
        sliceIndex: Number(spot.sliceIndex),
        kind: spot.kind || "highlight",
        x: Number(spot.x),
        y: Number(spot.y),
        name: spot.name ?? "",
      };
      for (const def of SPOT_LOCALE_DEFS) {
        if (def.nameKey !== "name") {
          item[def.nameKey] = spot[def.nameKey] ?? "";
        }
        item[def.descriptionKey] = spot[def.descriptionKey] ?? "";
      }
      return item;
    });

  if (exportSpots.length === 0) {
    return {
      spots: [
        {
          sliceIndex: 0,
          kind: "highlight",
          x: 50,
          y: 50,
          name: "（日本語名）",
          nameen: "(English name)",
          name_zh: "",
          name_fr: "",
          name_es: "",
          name_ko: "",
          description: "解説文（日本語）",
          descriptionen: "Commentary (English)",
          description_zh: "",
          description_fr: "",
          description_es: "",
          description_ko: "",
        },
      ],
    };
  }
  return { spots: exportSpots };
}

function LocaleFieldGroup({ spot, onUpdate }) {
  return (
    <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-3">
      {SPOT_LOCALE_DEFS.map((def) => (
        <div
          key={def.locale}
          className="rounded border border-slate-100 bg-slate-50 p-2"
        >
          <p className="mb-1 text-[11px] font-semibold text-slate-600">
            {def.label} 名称*
            <span className="ml-1 font-normal text-slate-400">
              ({def.nameKey} / {def.descriptionKey})
            </span>
          </p>
          <input
            type="text"
            value={spot[def.nameKey] ?? ""}
            onChange={(event) =>
              onUpdate(spot.id, def.nameKey, event.target.value)
            }
            placeholder={`名称 (${def.nameKey})`}
            className={inputClass}
          />
          <textarea
            rows={2}
            value={spot[def.descriptionKey] ?? ""}
            onChange={(event) =>
              onUpdate(spot.id, def.descriptionKey, event.target.value)
            }
            placeholder={`解説 (${def.descriptionKey})`}
            className={`${inputClass} mt-1.5 resize-y`}
          />
        </div>
      ))}
    </div>
  );
}

function SpotEditorCard({
  spot,
  work,
  viewerHref,
  onUpdate,
  onDelete,
  deletingId,
}) {
  const slices = work?.slices || [];
  const isPanorama = spot.scope === "panorama";

  return (
    <li className="rounded border border-slate-200 bg-white p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-wrap items-end gap-2">
          <code className="rounded bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">
            {spot.id}
          </code>

          <label className={labelClass}>
            種別 kind
            <select
              value={spot.kind}
              onChange={(event) =>
                onUpdate(spot.id, "kind", event.target.value)
              }
              className="rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800 outline-none focus:border-blue-500"
            >
              {SPOT_KIND_OPTIONS.map((kind) => (
                <option key={kind} value={kind}>
                  {kind}（{SPOT_KIND_LABELS[kind]}）
                </option>
              ))}
            </select>
          </label>

          {isPanorama ? (
            <span className="rounded bg-slate-100 px-2 py-1 text-[11px] text-slate-500">
              パノラマ（スライス移動なし）
            </span>
          ) : slices.length > 0 ? (
            <label className={labelClass}>
              スライス移動
              <select
                value={String(spot.targetSliceIndex ?? "")}
                onChange={(event) =>
                  onUpdate(spot.id, "targetSliceIndex", event.target.value)
                }
                className="max-w-[200px] rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800 outline-none focus:border-blue-500"
              >
                {slices.map((slice) => (
                  <option key={slice.sliceIndex} value={String(slice.sliceIndex)}>
                    {slice.sliceIndex}: {slice.imageName || "（画像名なし）"}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          <label className={`${labelClass} w-20`}>
            x
            <input
              type="number"
              step="0.1"
              min="0"
              max="100"
              value={spot.x}
              onChange={(event) => onUpdate(spot.id, "x", event.target.value)}
              className="rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800 outline-none focus:border-blue-500"
            />
          </label>
          <label className={`${labelClass} w-20`}>
            y
            <input
              type="number"
              step="0.1"
              min="0"
              max="100"
              value={spot.y}
              onChange={(event) => onUpdate(spot.id, "y", event.target.value)}
              className="rounded border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800 outline-none focus:border-blue-500"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <a
            href={viewerHref}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded border border-blue-300 bg-blue-50 px-2 py-1 text-[11px] font-medium text-blue-700 hover:bg-blue-100"
          >
            ビューワで座標を調整 ↗
          </a>
          <button
            type="button"
            onClick={() => onDelete(spot)}
            disabled={deletingId === spot.id}
            className="rounded border border-red-300 bg-white px-2 py-1 text-[11px] font-medium text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {deletingId === spot.id ? "削除中…" : "削除"}
          </button>
        </div>
      </div>

      <LocaleFieldGroup spot={spot} onUpdate={onUpdate} />
    </li>
  );
}

export function SpotEditorPanel({
  selectedWork,
  drafts = [],
  dirty = false,
  saving = false,
  adding = false,
  deletingId = "",
  error = "",
  loading = false,
  newSpot,
  onChangeNewSpot,
  onUpdateDraft,
  onAddSpot,
  onSaveAll,
  onDeleteSpot,
  onImportSpotsJson,
}) {
  const [jsonOpen, setJsonOpen] = useState(false);
  const [jsonPasteText, setJsonPasteText] = useState("");
  const [jsonMessage, setJsonMessage] = useState("");
  const [jsonError, setJsonError] = useState("");

  const viewerHref = selectedWork
    ? `/${selectedWork.titleen || selectedWork.slug}?editSpots=1`
    : "";

  const slices = selectedWork?.slices || [];
  const newSpotSlice = useMemo(
    () =>
      slices.find(
        (slice) => slice.sliceIndex === Number(newSpot?.sliceIndex)
      ) ||
      slices[Number(newSpot?.sliceIndex)] ||
      null,
    [slices, newSpot?.sliceIndex]
  );

  const groups = useMemo(() => {
    const map = new Map();
    for (const spot of drafts) {
      const key =
        spot.scope === "panorama" || spot.sliceIndex == null
          ? "panorama"
          : spot.sliceIndex;
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(spot);
    }
    return Array.from(map.entries()).map(([key, spots]) => {
      if (key === "panorama") {
        return { key, title: "パノラマ（全体）", spots };
      }
      const slice = slices.find((item) => item.sliceIndex === key);
      return {
        key,
        title: slice?.imageName
          ? `スライス ${key}: ${slice.imageName}`
          : `スライス ${key}`,
        spots,
      };
    });
  }, [drafts, slices]);

  const handleCopySpotsJson = async () => {
    setJsonError("");
    setJsonMessage("");
    const text = JSON.stringify(buildSpotsJsonExport(drafts), null, 2);
    try {
      await navigator.clipboard.writeText(text);
      setJsonMessage("現在のスポット JSON をクリップボードにコピーしました。");
    } catch {
      setJsonPasteText(text);
      setJsonMessage(
        "コピーできないため、下のテキスト欄に JSON を展開しました。"
      );
    }
  };

  const handleValidateAndSaveSpotsJson = async () => {
    setJsonError("");
    setJsonMessage("");
    const raw = String(jsonPasteText || "").trim();
    if (!raw) {
      setJsonError("JSON を貼り付けてください");
      return;
    }
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (err) {
      setJsonError(`JSON の構文エラー: ${err?.message || "解析できません"}`);
      return;
    }
    const rawSpots = Array.isArray(parsed) ? parsed : parsed?.spots;
    if (!Array.isArray(rawSpots) || rawSpots.length === 0) {
      setJsonError('「{ "spots": [ ... ] }」形式で spots 配列を指定してください');
      return;
    }
    const validation = validateSpotsImportArray(rawSpots);
    if (!validation.ok) {
      setJsonError(validation.error);
      return;
    }
    if (slices.length > 0) {
      const outOfRange = validation.spots.find(
        (spot) => spot.sliceIndex >= slices.length
      );
      if (outOfRange) {
        setJsonError(
          `sliceIndex ${outOfRange.sliceIndex} が範囲外です（0〜${slices.length - 1}）`
        );
        return;
      }
    }
    if (
      typeof window !== "undefined" &&
      !window.confirm(
        `${selectedWork.title || selectedWork.titleen || selectedWork.slug} の既存スポットを ${validation.spots.length} 件で置き換えて保存しますか？`
      )
    ) {
      return;
    }
    const result = await onImportSpotsJson?.(
      selectedWork.fileSlug || selectedWork.slug,
      validation.spots
    );
    if (!result?.ok) {
      setJsonError(
        result?.error || "JSON の検証または保存に失敗しました"
      );
      return;
    }
    setJsonMessage(
      `JSON を検証して保存しました（${result.importedCount ?? validation.spots.length}件）。`
    );
  };

  if (!selectedWork) {
    return (
      <section className={cardClass}>
        <p className="py-8 text-center text-sm text-slate-500">
          {loading
            ? "作品一覧を読み込み中です…"
            : "左の作品一覧から管理する作品を選択してください。"}
        </p>
      </section>
    );
  }

  return (
    <section className="flex min-w-0 flex-col gap-3">
      {error && (
        <p className="rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <div className={cardClass}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-bold text-slate-800">
              {selectedWork.title || selectedWork.titleen || selectedWork.slug}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {selectedWork.titleen || selectedWork.slug}
              {selectedWork.typeen ? ` · ${selectedWork.typeen}` : ""}
              {` · スライス ${selectedWork.sliceCount} · スポット ${selectedWork.spotCount}`}
            </p>
          </div>
          <a
            href={viewerHref}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded border border-blue-300 bg-blue-50 px-2.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-100"
          >
            ビューワで座標を調整 ↗
          </a>
        </div>
        <p className="mt-1.5 text-[11px] text-slate-400">
          直通リンク: {viewerHref}（新規タブで開きます）
        </p>
      </div>

      <div className={cardClass}>
        <button
          type="button"
          onClick={() => setJsonOpen((prev) => !prev)}
          aria-expanded={jsonOpen}
          className="flex w-full flex-wrap items-center justify-between gap-2 text-left"
        >
          <span className="text-sm font-bold text-slate-800">
            {jsonOpen ? "▾" : "▸"} スポットエディタ（JSON）
          </span>
          <span className="text-[11px] text-slate-500">
            AI 等で作成した spots 配列 JSON を貼り付けて一括検証・保存
          </span>
        </button>

        {jsonOpen && (
          <div className="mt-3">
            <p className="text-[11px] text-slate-500">
              貼り付け形式:{" "}
              <code className="rounded bg-slate-100 px-1 py-0.5">
                {'{ "spots": [ { "sliceIndex": 0, "kind": "ritual", "x": 50, "y": 50, "name": "..." } ] }'}
              </code>
            </p>

            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleCopySpotsJson}
                className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                現在のスポット JSON をコピー
              </button>
            </div>

            <label
              htmlFor="dev-spots-json-paste"
              className="mt-3 block text-[11px] font-medium text-slate-600"
            >
              貼り付け用 JSON（spots 配列）
            </label>
            <textarea
              id="dev-spots-json-paste"
              value={jsonPasteText}
              onChange={(event) => setJsonPasteText(event.target.value)}
              placeholder='{ "spots": [ ... ] }'
              rows={14}
              className={`${inputClass} mt-1 resize-y font-mono text-xs`}
            />

            {jsonError && (
              <p className="mt-2 whitespace-pre-wrap rounded border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                {jsonError}
              </p>
            )}
            {jsonMessage && (
              <p className="mt-2 text-xs font-semibold text-emerald-700">
                {jsonMessage}
              </p>
            )}

            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleValidateAndSaveSpotsJson}
                disabled={saving}
                className="rounded bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? "保存中…" : "JSON を検証して保存"}
              </button>
            </div>
          </div>
        )}
      </div>

      <form onSubmit={onAddSpot} className={cardClass}>
        <h3 className="text-sm font-bold text-slate-800">新規スポット追加</h3>

        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <label className={labelClass}>
            スライス番号
            <select
              value={newSpot.sliceIndex}
              onChange={(event) =>
                onChangeNewSpot("sliceIndex", event.target.value)
              }
              className={inputClass}
              disabled={slices.length === 0}
            >
              {slices.length > 0 ? (
                slices.map((slice) => (
                  <option key={slice.sliceIndex} value={String(slice.sliceIndex)}>
                    {slice.sliceIndex}: {slice.imageName || "（画像名なし）"}
                  </option>
                ))
              ) : (
                <option value="0">スライスなし</option>
              )}
            </select>
          </label>

          <label className={labelClass}>
            種別 kind
            <select
              value={newSpot.kind}
              onChange={(event) => onChangeNewSpot("kind", event.target.value)}
              className={inputClass}
            >
              {SPOT_KIND_OPTIONS.map((kind) => (
                <option key={kind} value={kind}>
                  {kind}（{SPOT_KIND_LABELS[kind]}）
                </option>
              ))}
            </select>
          </label>

          <label className={labelClass}>
            x（0〜100）
            <input
              type="number"
              step="0.1"
              min="0"
              max="100"
              value={newSpot.x}
              onChange={(event) => onChangeNewSpot("x", event.target.value)}
              className={inputClass}
            />
          </label>

          <label className={labelClass}>
            y（0〜100）
            <input
              type="number"
              step="0.1"
              min="0"
              max="100"
              value={newSpot.y}
              onChange={(event) => onChangeNewSpot("y", event.target.value)}
              className={inputClass}
            />
          </label>

          <label className={labelClass}>
            日本語名 name
            <input
              type="text"
              value={newSpot.name}
              onChange={(event) => onChangeNewSpot("name", event.target.value)}
              placeholder="例: 源氏物語 第一帖"
              className={inputClass}
            />
          </label>

          <label className={labelClass}>
            英語名 nameen
            <input
              type="text"
              value={newSpot.nameen}
              onChange={(event) =>
                onChangeNewSpot("nameen", event.target.value)
              }
              placeholder="例: Tale of Genji, Chapter 1"
              className={inputClass}
            />
          </label>
        </div>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] text-slate-500">
            スライス画像プレビュー:{" "}
            {newSpotSlice
              ? `${newSpotSlice.sliceIndex} — ${newSpotSlice.imageName || "（画像名なし）"}`
              : "（スライスなし）"}
          </p>
          <button
            type="submit"
            disabled={adding}
            className="rounded bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {adding ? "追加中…" : "新規スポットを追加"}
          </button>
        </div>
      </form>

      <div className={cardClass}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-slate-800">
              既存スポット（{drafts.length}件）
            </h3>
            <p className="text-[11px] text-slate-500">
              {dirty ? "未保存の変更があります。" : "変更はありません。"}
            </p>
          </div>
          <button
            type="button"
            onClick={onSaveAll}
            disabled={saving || !dirty}
            className="rounded bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? "保存中…" : "変更を一括保存"}
          </button>
        </div>

        {groups.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-500">
            この作品にはまだスポットが登録されていません。
          </p>
        ) : (
          <div className="flex flex-col gap-4">
            {groups.map((group) => (
              <div key={String(group.key)}>
                <h4 className="mb-2 border-b border-slate-200 pb-1 text-xs font-semibold text-slate-600">
                  {group.title}（{group.spots.length}件）
                </h4>
                <ul className="flex flex-col gap-2">
                  {group.spots.map((spot) => (
                    <SpotEditorCard
                      key={spot.id}
                      spot={spot}
                      work={selectedWork}
                      viewerHref={viewerHref}
                      onUpdate={onUpdateDraft}
                      onDelete={onDeleteSpot}
                      deletingId={deletingId}
                    />
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
