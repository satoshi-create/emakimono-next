import { useState } from "react";
import { SlicePreviewCanvas } from "@/components/dev/uploadScroll/SlicePreviewCanvas";
import { SliceOutputPreviewModal } from "@/components/dev/uploadScroll/SliceOutputPreviewModal";
import { buildScrollUploadAiPrompt } from "@/libs/dev/uploadScroll/buildScrollUploadAiPrompt";

const dropZoneClass = (dragging) =>
  `rounded-none min-h-[120px] flex flex-col items-center justify-center text-center px-4 py-8 mb-4 cursor-pointer border-2 border-dashed ${
    dragging ? "border-blue-500 bg-blue-50" : "border-slate-400 bg-slate-50"
  }`;

const sectionCardClass =
  "border border-slate-200 rounded-none bg-white p-3 flex flex-col gap-3";

function QualityRangeSlider({ id, label, min, max, step, value, onChange }) {
  return (
    <div className="min-w-0">
      <div className="flex items-center justify-between gap-2 mb-1">
        <label htmlFor={id} className="text-[13px] text-slate-600 whitespace-nowrap">
          {label}
        </label>
        <span className="text-[13px] font-medium text-slate-800 tabular-nums shrink-0">
          {value}%
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseInt(e.target.value, 10))}
        className="w-full accent-sky-600"
      />
    </div>
  );
}

export function AutoSlicePanel({
  slicePanelOpen,
  setSlicePanelOpen,
  isRawSliceDragging,
  setIsRawSliceDragging,
  rawSliceDragCounterRef,
  addRawSliceSources,
  rawSliceInputRef,
  rawSliceSourceFiles,
  setRawSliceSourceFiles,
  rawSlicePreviews = [],
  rawSlicePreviewUrl,
  rawSlicePreviewRef,
  handleRawSlicePreviewPointerMove,
  resolveCutRatioAtClientX,
  previewFitMode = "scroll",
  setPreviewFitMode,
  previewHeight = 280,
  setPreviewHeight,
  setCustomDragCutIndex,
  setCustomDragState,
  customDragState,
  customCutsByFile = {},
  clearAllCustomCuts,
  sortCustomCutsForFile,
  setRawSlicePreviewRef,
  getPreviewIntervalsForFile,
  getPreviewBoundaryRatiosForFile,
  sliceMode,
  setSliceMode,
  addCustomCutAtRatio,
  previewIntervals,
  customCuts,
  removeCustomCutAt,
  previewBoundaryRatios,
  sliceAspectRatio,
  setSliceAspectRatio,
  sharpenPercent = 25,
  setSharpenPercent,
  brightnessPercent = 100,
  setBrightnessPercent,
  contrastPercent = 100,
  setContrastPercent,
  saturationPercent = 100,
  setSaturationPercent,
  resetSliceQuality,
  sliceCount,
  setSliceCount,
  overlapPercent,
  setOverlapPercent,
  isRtlSlice,
  setIsRtlSlice,
  isHighResSlice = false,
  setIsHighResSlice,
  initCustomCutsFromCount,
  isSlicing,
  runAutoSlice,
  sliceGenMessage,
  sliceStats = [],
  numberedListCount = 0,
  clearAllNumberedImages,
  indexSheetUrl = "",
  isIndexSheetGenerating = false,
  generateCurrentIndexSheet,
  scrollId = "",
  scrollConfigTemplateYaml = "",
  aiSourceUrls = "",
  setAiSourceUrls,
  sliceQualityPreviewUrl = "",
  sliceQualityPreviewMeta = null,
  previewQualityFileIndex = 0,
  selectedPreviewIntervalIndex = 0,
  selectPreviewInterval,
}) {
  const [promptCopyMessage, setPromptCopyMessage] = useState("");
  const [outputPreviewOpen, setOutputPreviewOpen] = useState(false);
  const [outputPreviewZoom, setOutputPreviewZoom] = useState(1);
  const aiPromptDisabled = numberedListCount === 0;

  const resolveTemplateYaml = async () => {
    if (scrollConfigTemplateYaml.trim()) return scrollConfigTemplateYaml;
    try {
      const r = await fetch("/api/dev/scroll-templates?id=_template");
      if (r.ok) {
        const data = await r.json();
        if (typeof data?.yaml === "string") return data.yaml;
      }
    } catch {
      /* fetch 失敗時はテンプレート無しで続行 */
    }
    return "";
  };

  const copyAiPrompt = async () => {
    const total = numberedListCount;
    const templateYaml = await resolveTemplateYaml();
    const text = buildScrollUploadAiPrompt({
      scrollId,
      total,
      isRtl: isRtlSlice,
      templateYaml,
      sourceUrls: aiSourceUrls,
    });
    try {
      await navigator.clipboard.writeText(text);
      setPromptCopyMessage("AI 用プロンプトをコピーしました");
    } catch {
      setPromptCopyMessage("クリップボードへのコピーに失敗しました");
    }
  };

  return (
    <details
      id="auto-slice-panel"
      className="mb-4 border border-slate-200 rounded-none px-3.5 py-3 bg-slate-50"
      open={slicePanelOpen}
      onToggle={(e) => setSlicePanelOpen(e.target.open)}
    >
      <summary className="cursor-pointer font-bold text-sm text-slate-700">
        長尺元画像から自動スライス生成
      </summary>
      <div className="mt-3 flex flex-col gap-3">
        <div
          role="button"
          tabIndex={0}
          className={dropZoneClass(isRawSliceDragging)}
          onDragEnter={(e) => {
            e.preventDefault();
            rawSliceDragCounterRef.current += 1;
            setIsRawSliceDragging(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            rawSliceDragCounterRef.current -= 1;
            if (rawSliceDragCounterRef.current <= 0) {
              rawSliceDragCounterRef.current = 0;
              setIsRawSliceDragging(false);
            }
          }}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            rawSliceDragCounterRef.current = 0;
            setIsRawSliceDragging(false);
            addRawSliceSources(e.dataTransfer.files);
          }}
          onClick={() => rawSliceInputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") rawSliceInputRef.current?.click();
          }}
        >
          <p className="m-0 text-[13px] text-slate-700">
            長尺元画像をドロップ / クリック（複数可）
          </p>
          <p className="mt-1.5 mb-0 text-xs text-slate-500">
            選択済み: {rawSliceSourceFiles.length} ファイル
          </p>
        </div>
        <input
          ref={rawSliceInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          onChange={(e) => {
            addRawSliceSources(e.target.files);
            e.target.value = "";
          }}
        />
        <SlicePreviewCanvas
          rawSlicePreviews={rawSlicePreviews}
          rawSlicePreviewUrl={rawSlicePreviewUrl}
          rawSlicePreviewRef={rawSlicePreviewRef}
          setRawSlicePreviewRef={setRawSlicePreviewRef}
          previewFitMode={previewFitMode}
          setPreviewFitMode={setPreviewFitMode}
          previewHeight={previewHeight}
          setPreviewHeight={setPreviewHeight}
          customCutsByFile={customCutsByFile}
          customCuts={customCuts}
          getPreviewIntervalsForFile={getPreviewIntervalsForFile}
          getPreviewBoundaryRatiosForFile={getPreviewBoundaryRatiosForFile}
          previewIntervals={previewIntervals}
          previewBoundaryRatios={previewBoundaryRatios}
          sliceMode={sliceMode}
          customDragState={customDragState}
          setCustomDragState={setCustomDragState}
          setCustomDragCutIndex={setCustomDragCutIndex}
          handleRawSlicePreviewPointerMove={handleRawSlicePreviewPointerMove}
          resolveCutRatioAtClientX={resolveCutRatioAtClientX}
          addCustomCutAtRatio={addCustomCutAtRatio}
          removeCustomCutAt={removeCustomCutAt}
          sortCustomCutsForFile={sortCustomCutsForFile}
          sliceQualityPreviewUrl={sliceQualityPreviewUrl}
          sliceQualityPreviewMeta={sliceQualityPreviewMeta}
          previewQualityFileIndex={previewQualityFileIndex}
          selectedPreviewIntervalIndex={selectedPreviewIntervalIndex}
          selectPreviewInterval={selectPreviewInterval}
          onOpenOutputPreview={() => {
            setOutputPreviewZoom(1);
            setOutputPreviewOpen(true);
          }}
        />
        <SliceOutputPreviewModal
          open={outputPreviewOpen}
          onClose={() => setOutputPreviewOpen(false)}
          previewUrl={sliceQualityPreviewUrl}
          meta={sliceQualityPreviewMeta}
          sharpenPercent={sharpenPercent}
          setSharpenPercent={setSharpenPercent}
          brightnessPercent={brightnessPercent}
          setBrightnessPercent={setBrightnessPercent}
          contrastPercent={contrastPercent}
          setContrastPercent={setContrastPercent}
          saturationPercent={saturationPercent}
          setSaturationPercent={setSaturationPercent}
          resetSliceQuality={resetSliceQuality}
          zoom={outputPreviewZoom}
          setZoom={setOutputPreviewZoom}
        />
        <div className={sectionCardClass}>
          <p className="m-0 text-[13px] font-bold text-slate-700">① 分割モード・カット設定</p>
          <div className="flex flex-wrap gap-2">
            {[
              ["aspect", "一定幅・比率指定"],
              ["count", "分割数指定（屏風・扇数）"],
              ["custom", "自由区切り線指定"],
            ].map(([mode, label]) => (
              <button
                key={mode}
                type="button"
                onClick={() => setSliceMode(mode)}
                className={`px-2.5 py-1.5 text-[13px] rounded-none border cursor-pointer text-slate-700 ${
                  sliceMode === mode
                    ? "font-bold border-sky-600 bg-sky-100"
                    : "font-medium border-slate-300 bg-white"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
          {sliceMode === "aspect" || sliceMode === "count" ? (
            <div className="grid grid-cols-[repeat(auto-fill,minmax(160px,1fr))] gap-3 items-end">
              {sliceMode === "aspect" ? (
                <label className="text-[13px] text-slate-600">
                  1コマ横幅比率（高さ=1）
                  <input
                    type="number"
                    min={0.1}
                    step={0.1}
                    value={sliceAspectRatio}
                    onChange={(e) => setSliceAspectRatio(parseFloat(e.target.value) || 1.5)}
                    className="block w-full mt-1 py-1.5 px-2 border border-slate-300"
                  />
                </label>
              ) : null}
              {sliceMode === "count" ? (
                <label className="text-[13px] text-slate-600">
                  分割数（例: 屏風 6 扇）
                  <input
                    type="number"
                    min={2}
                    step={1}
                    value={sliceCount}
                    onChange={(e) => setSliceCount(Math.max(2, parseInt(e.target.value, 10) || 2))}
                    className="block w-full mt-1 py-1.5 px-2 border border-slate-300"
                  />
                </label>
              ) : null}
              <label className="text-[13px] text-slate-600">
                オーバーラップ率（0〜30%）
                <input
                  type="number"
                  min={0}
                  max={30}
                  step={1}
                  value={overlapPercent}
                  onChange={(e) => {
                    const v = Math.min(30, Math.max(0, parseInt(e.target.value, 10) || 0));
                    setOverlapPercent(v);
                  }}
                  className="block w-full mt-1 py-1.5 px-2 border border-slate-300"
                />
              </label>
            </div>
          ) : null}
          {sliceMode === "custom" ? (
            <>
              <div className="flex flex-wrap gap-2 items-end">
                <label className="text-[13px] text-slate-600">
                  均等分割 N
                  <input
                    type="number"
                    min={2}
                    step={1}
                    value={sliceCount}
                    onChange={(e) => setSliceCount(Math.max(2, parseInt(e.target.value, 10) || 2))}
                    className="block w-[72px] mt-1 py-1.5 px-2 border border-slate-300"
                  />
                </label>
                <button
                  type="button"
                  onClick={initCustomCutsFromCount}
                  className="px-2.5 py-1.5 text-[13px] rounded-none border border-slate-300 bg-white cursor-pointer"
                >
                  初期線を生成
                </button>
                <button
                  type="button"
                  onClick={() => clearAllCustomCuts?.()}
                  className="px-2.5 py-1.5 text-[13px] rounded-none border border-slate-300 bg-white cursor-pointer"
                >
                  全クリア
                </button>
              </div>
              <p className="m-0 text-xs text-slate-500 leading-[1.5]">
                プレビュー上をクリックで赤線追加 · ドラッグで微調整 · ダブルクリックで削除。
                区切り線0本の場合は画像全体を1コマとして出力します。
              </p>
              {customCuts.length > 0 ? (
                <ul className="m-0 p-0 list-none text-xs text-slate-600">
                  {customCuts.map((ratio, cutIndex) => (
                    <li
                      key={`list-${cutIndex}-${ratio.toFixed(4)}`}
                      className="flex items-center gap-2 mb-1"
                    >
                      <span>区切り {cutIndex + 1}: {(ratio * 100).toFixed(2)}%</span>
                      <button
                        type="button"
                        aria-label="削除"
                        onClick={() => removeCustomCutAt(cutIndex)}
                        className="border-0 bg-transparent text-red-600 cursor-pointer text-base leading-none"
                      >
                        ×
                      </button>
                    </li>
                  ))}
                </ul>
              ) : null}
            </>
          ) : null}
        </div>

        <div className={sectionCardClass}>
          <div className="flex items-start justify-between gap-2">
            <p className="m-0 text-[13px] font-bold text-slate-700">② 画質調整</p>
            {typeof resetSliceQuality === "function" ? (
              <button
                type="button"
                onClick={resetSliceQuality}
                className="shrink-0 px-2 py-1 text-[11px] rounded-none border border-slate-300 bg-slate-50 text-slate-600 cursor-pointer whitespace-nowrap"
              >
                画質をリセット
              </button>
            ) : null}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-3">
            <QualityRangeSlider
              id="slice-sharpen"
              label="シャープネス（0〜100%）"
              min={0}
              max={100}
              step={1}
              value={sharpenPercent}
              onChange={(v) => setSharpenPercent?.(Math.min(100, Math.max(0, v)))}
            />
            <QualityRangeSlider
              id="slice-brightness"
              label="明るさ（50〜150%）"
              min={50}
              max={150}
              step={1}
              value={brightnessPercent}
              onChange={(v) => setBrightnessPercent?.(Math.min(150, Math.max(50, v)))}
            />
            <QualityRangeSlider
              id="slice-contrast"
              label="コントラスト（50〜150%）"
              min={50}
              max={150}
              step={1}
              value={contrastPercent}
              onChange={(v) => setContrastPercent?.(Math.min(150, Math.max(50, v)))}
            />
            <QualityRangeSlider
              id="slice-saturation"
              label="彩度（0〜200%）"
              min={0}
              max={200}
              step={1}
              value={saturationPercent}
              onChange={(v) => setSaturationPercent?.(Math.min(200, Math.max(0, v)))}
            />
          </div>
        </div>

        <div className={sectionCardClass}>
          <p className="m-0 text-[13px] font-bold text-slate-700">③ 出力オプション＆実行</p>
          <div className="flex flex-wrap gap-x-6 gap-y-2">
            <label className="flex items-center gap-2 text-[13px] text-slate-600">
              <input
                type="checkbox"
                checked={isRtlSlice}
                onChange={(e) => setIsRtlSlice(e.target.checked)}
              />
              右端から左へスライス（_01, _02…）
            </label>
            {typeof setIsHighResSlice === "function" ? (
              <label
                className={`flex items-center gap-2 text-[13px] ${
                  isHighResSlice ? "text-sky-700 font-semibold" : "text-slate-600 font-normal"
                }`}
              >
                <input
                  type="checkbox"
                  checked={isHighResSlice}
                  onChange={(e) => setIsHighResSlice(e.target.checked)}
                />
                超高精細モード（最大1600px・品質95%）
              </label>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-2 items-center">
            <button
              type="button"
              disabled={isSlicing}
              onClick={() => runAutoSlice()}
              className={`px-3.5 py-2 text-sm font-semibold rounded-none border border-sky-500 ${
                isSlicing
                  ? "bg-slate-200 text-slate-500 cursor-not-allowed"
                  : "bg-sky-600 text-white cursor-pointer"
              }`}
            >
              {isSlicing ? "スライス生成中…" : "スライスを生成して連番リストへセット"}
            </button>
            {rawSliceSourceFiles.length > 0 ? (
              <button
                type="button"
                disabled={isSlicing}
                onClick={() => setRawSliceSourceFiles([])}
                className={`px-3 py-2 text-[13px] rounded-none border border-slate-300 bg-white text-slate-600 ${
                  isSlicing ? "cursor-not-allowed" : "cursor-pointer"
                }`}
              >
                元画像選択をクリア
              </button>
            ) : null}
            {numberedListCount > 0 ? (
              <button
                type="button"
                disabled={isSlicing}
                onClick={() => clearAllNumberedImages?.()}
                className={`px-3 py-2 text-[13px] rounded-none border border-red-300 bg-white text-red-700 ${
                  isSlicing ? "cursor-not-allowed" : "cursor-pointer"
                }`}
              >
                {`連番リストをすべてクリア（${numberedListCount}枚）`}
              </button>
            ) : null}
          </div>
        </div>
        {sliceGenMessage ? (
          <p
            className={`m-0 text-[13px] ${
              sliceGenMessage.includes("失敗") ? "text-red-600" : "text-emerald-700"
            }`}
          >
            {sliceGenMessage}
          </p>
        ) : null}
        {sliceStats.length > 0 ? (
          <div className="flex flex-col gap-1.5">
            <table className="w-full border-collapse border border-slate-200 rounded-none bg-white text-xs text-slate-600">
              <thead>
                <tr className="bg-slate-50 text-left text-slate-500">
                  <th className="px-2 py-1 font-medium border-b border-slate-200">ファイル名</th>
                  <th className="px-2 py-1 font-medium border-b border-slate-200">出力サイズ</th>
                  <th className="px-2 py-1 font-medium border-b border-slate-200 text-right">ファイルサイズ</th>
                </tr>
              </thead>
              <tbody>
                {sliceStats.map((stat) => (
                  <tr key={`${stat.index}-${stat.fileName}`} className="border-b border-slate-100 last:border-b-0">
                    <td className="px-2 py-1 text-slate-700 break-all">{stat.fileName}</td>
                    <td className="px-2 py-1 whitespace-nowrap">
                      {stat.width} × {stat.height} px
                    </td>
                    <td className="px-2 py-1 text-right whitespace-nowrap">
                      {(stat.bytes / 1024).toFixed(1)} KB
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="m-0 text-xs text-slate-500">
              出力形式: JPEG（品質 {isHighResSlice ? "0.95（高精細）" : "0.92"}）・画質 明{brightnessPercent}% コントラスト{contrastPercent}% 彩{saturationPercent}%・シャープネス {sharpenPercent}%・アップスケールなし
            </p>
          </div>
        ) : null}
        <div className="border border-slate-200 rounded-none bg-white p-3 flex flex-col gap-2">
          <p className="m-0 text-[13px] font-bold text-slate-700">
            AI 用 YAML 作成サポート
          </p>
          <p className="m-0 text-xs text-slate-500 leading-[1.5]">
            全スライスを左上の連番バッジ付きで1枚にまとめます。AI に渡して scenes[].range を正確に指定させます。
          </p>
          {typeof setAiSourceUrls === "function" ? (
            <label className="flex flex-col gap-1 text-[13px] text-slate-600">
              <span>出典先 URL（任意・1行に1件）</span>
              <textarea
                rows={3}
                value={aiSourceUrls}
                onChange={(e) => setAiSourceUrls(e.target.value)}
                placeholder="https://example.org/collection/..."
                className="w-full py-1.5 px-2 text-xs font-mono border border-slate-300 rounded-none resize-y min-h-[4.5rem]"
              />
            </label>
          ) : null}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={numberedListCount === 0 || isIndexSheetGenerating}
              onClick={() => generateCurrentIndexSheet?.()}
              className={`px-3 py-1.5 text-[13px] rounded-none border border-slate-300 ${
                numberedListCount === 0 || isIndexSheetGenerating
                  ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                  : "bg-white text-slate-700 cursor-pointer"
              }`}
            >
              {isIndexSheetGenerating
                ? "シート生成中…"
                : indexSheetUrl
                  ? "番号付きシートを再作成"
                  : "AI用インデックスシートを作成"}
            </button>
            {indexSheetUrl ? (
              <a
                href={indexSheetUrl}
                download="slice_index_sheet.jpg"
                className="inline-block px-3 py-1.5 text-[13px] font-semibold rounded-none border border-sky-600 bg-sky-600 text-white no-underline"
              >
                番号付きコンタクトシートをダウンロード（slice_index_sheet.jpg）
              </a>
            ) : null}
            <button
              type="button"
              disabled={aiPromptDisabled}
              onClick={copyAiPrompt}
              title={
                numberedListCount === 0
                  ? "連番リストに画像を追加するとコピーできます"
                  : "YAML 作成用の AI プロンプトをクリップボードにコピー"
              }
              suppressHydrationWarning
              className={`px-3 py-1.5 text-[13px] rounded-none border border-slate-300 ${
                aiPromptDisabled
                  ? "bg-slate-100 text-slate-400 cursor-not-allowed"
                  : "bg-white text-slate-700 cursor-pointer"
              }`}
            >
              AI 用プロンプトをコピー
            </button>
          </div>
          {indexSheetUrl ? (
            <a
              href={indexSheetUrl}
              target="_blank"
              rel="noreferrer"
              className="block w-fit max-w-full border border-slate-200"
              title="別タブで原寸表示"
            >
              <img
                src={indexSheetUrl}
                alt="番号付きコンタクトシートのプレビュー"
                className="block max-h-52 max-w-full object-contain"
              />
            </a>
          ) : null}
          {promptCopyMessage ? (
            <p className="m-0 text-xs text-slate-600">{promptCopyMessage}</p>
          ) : null}
        </div>
      </div>
    </details>
  );
}
