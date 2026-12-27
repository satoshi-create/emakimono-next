import { tDevUpload } from "@/libs/dev/uploadScroll/devUploadMessages";

export function SliceOutputPreviewModal({
  open,
  onClose,
  previewUrl,
  meta,
  sharpenPercent = 0,
  setSharpenPercent,
  brightnessPercent = 100,
  setBrightnessPercent,
  contrastPercent = 100,
  setContrastPercent,
  saturationPercent = 100,
  setSaturationPercent,
  resetSliceQuality,
  zoom,
  setZoom,
}) {
  if (!open || !previewUrl) return null;

  const label = meta?.label ? ` · ${meta.label}` : "";
  const size =
    meta?.width && meta?.height ? ` · ${meta.width}×${meta.height}px` : "";

  return (
    <div
      onClick={() => onClose?.()}
      className="fixed inset-0 z-[9999] bg-slate-900/[0.85] flex flex-col p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="bg-white rounded-none px-4 py-2.5 mb-3 flex flex-wrap items-center justify-between gap-4"
      >
        <strong className="text-sm text-slate-900">
          {tDevUpload("sliceOutputOneFramePreview")}
          {label}
          {size}
        </strong>
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-2 text-[13px] text-slate-700">
            表示倍率:
            {[0.5, 1, 1.5, 2].map((z) => (
              <button
                key={z}
                type="button"
                onClick={() => setZoom?.(z)}
                className={`border-0 rounded-none px-2 py-1 text-[11px] cursor-pointer font-bold ${
                  zoom === z ? "bg-sky-600 text-white" : "bg-slate-200 text-slate-700"
                }`}
              >
                {Math.round(z * 100)}%
              </button>
            ))}
          </label>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px] text-slate-700">
            <label className="flex items-center gap-1.5 whitespace-nowrap">
              シャープネス
              <input
                type="range"
                min={0}
                max={100}
                step={5}
                value={sharpenPercent}
                onChange={(e) => setSharpenPercent?.(Number(e.target.value))}
                className="w-24"
              />
              <span className="[font-family:monospace] min-w-[36px] text-right">{sharpenPercent}%</span>
            </label>
            <label className="flex items-center gap-1.5 whitespace-nowrap">
              明るさ
              <input
                type="range"
                min={50}
                max={150}
                step={5}
                value={brightnessPercent}
                onChange={(e) => setBrightnessPercent?.(Number(e.target.value))}
                className="w-24"
              />
              <span className="[font-family:monospace] min-w-[36px] text-right">{brightnessPercent}%</span>
            </label>
            <label className="flex items-center gap-1.5 whitespace-nowrap">
              コントラスト
              <input
                type="range"
                min={50}
                max={150}
                step={5}
                value={contrastPercent}
                onChange={(e) => setContrastPercent?.(Number(e.target.value))}
                className="w-24"
              />
              <span className="[font-family:monospace] min-w-[36px] text-right">{contrastPercent}%</span>
            </label>
            <label className="flex items-center gap-1.5 whitespace-nowrap">
              彩度
              <input
                type="range"
                min={0}
                max={200}
                step={5}
                value={saturationPercent}
                onChange={(e) => setSaturationPercent?.(Number(e.target.value))}
                className="w-24"
              />
              <span className="[font-family:monospace] min-w-[36px] text-right">{saturationPercent}%</span>
            </label>
            {typeof resetSliceQuality === "function" ? (
              <button
                type="button"
                onClick={() => resetSliceQuality()}
                className="border border-slate-300 bg-slate-50 text-slate-700 rounded-none px-2 py-1 text-[11px] font-bold cursor-pointer"
              >
                リセット
              </button>
            ) : null}
          </div>
          <button
            type="button"
            onClick={() => onClose?.()}
            className="bg-red-100 text-red-700 border-0 rounded-none px-3 py-1.5 text-[13px] font-bold cursor-pointer"
          >
            閉じる
          </button>
        </div>
      </div>
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex-1 overflow-auto bg-slate-800 rounded-none flex justify-center items-start p-6"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={previewUrl}
          alt={tDevUpload("sliceOutputOneFramePreviewAlt")}
          className="block shadow-[0_4px_24px_rgba(0,0,0,0.5)] max-w-none"
          style={{
            width: meta?.width ? Math.round(meta.width * zoom) : undefined,
            height: meta?.height ? Math.round(meta.height * zoom) : undefined,
          }}
        />
      </div>
    </div>
  );
}