import { tDevUpload } from "@/libs/dev/uploadScroll/devUploadMessages";

export function SlicePreviewCanvas({
  rawSlicePreviews = [],
  rawSlicePreviewUrl,
  rawSlicePreviewRef,
  setRawSlicePreviewRef,
  previewFitMode = "scroll",
  setPreviewFitMode,
  previewHeight = 280,
  setPreviewHeight,
  customCutsByFile = {},
  customCuts = [],
  getPreviewIntervalsForFile,
  getPreviewBoundaryRatiosForFile,
  previewIntervals = [],
  previewBoundaryRatios = [],
  sliceMode,
  customDragState,
  setCustomDragState,
  setCustomDragCutIndex,
  handleRawSlicePreviewPointerMove,
  resolveCutRatioAtClientX,
  addCustomCutAtRatio,
  removeCustomCutAt,
  sortCustomCutsForFile,
}) {
  if (!(rawSlicePreviews.length > 0 || rawSlicePreviewUrl)) return null;

  const list =
    rawSlicePreviews.length > 0
      ? rawSlicePreviews
      : rawSlicePreviewUrl
        ? [{ url: rawSlicePreviewUrl, name: "" }]
        : [];

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center gap-2">
        {[
          ["scroll", tDevUpload("previewModeScroll")],
          ["fit", tDevUpload("previewModeFit")],
        ].map(([mode, label]) => (
          <button
            key={mode}
            type="button"
            onClick={() => setPreviewFitMode?.(mode)}
            className={`px-2.5 py-[5px] text-xs rounded-none border cursor-pointer text-slate-700 ${
              previewFitMode === mode
                ? "font-bold border-sky-600 bg-sky-100"
                : "font-medium border-slate-300 bg-white"
            }`}
          >
            {label}
          </button>
        ))}
        {previewFitMode === "scroll" ? (
          <label className="text-xs text-slate-600 flex items-center gap-1.5">
            {tDevUpload("previewHeight")}
            <input
              type="number"
              min={120}
              max={720}
              step={20}
              value={previewHeight}
              onChange={(e) => {
                const v = Math.min(720, Math.max(120, parseInt(e.target.value, 10) || 280));
                setPreviewHeight?.(v);
              }}
              className="w-[72px] py-1 px-1.5"
            />
          </label>
        ) : null}
      </div>
      <p className="m-0 text-[11px] text-slate-500">{tDevUpload("previewScrollHint")}</p>
      {list.map((item, fileIndex) => {
        const fileCuts = customCutsByFile[fileIndex] || (fileIndex === 0 ? customCuts : []);
        const fileIntervals =
          getPreviewIntervalsForFile?.(fileIndex) ??
          (fileIndex === 0 ? previewIntervals : []);
        const fileBoundaryRatios =
          getPreviewBoundaryRatiosForFile?.(fileIndex) ??
          (fileIndex === 0 ? previewBoundaryRatios : []);
        return (
          <div
            key={`${item.url}-${fileIndex}`}
            className={`w-full max-w-full overflow-y-auto rounded-none border border-slate-300 p-2 bg-white [direction:ltr] [-webkit-overflow-scrolling:touch] ${
              previewFitMode === "scroll" ? "overflow-x-auto" : "overflow-x-hidden"
            } ${fileIndex < list.length - 1 ? "mb-3" : "mb-0"}`}
            style={{
              minHeight: previewFitMode === "scroll" ? previewHeight + 16 : undefined,
            }}
          >
            <div className="flex flex-col gap-1 shrink-0">
              <span className="text-[11px] font-semibold text-slate-600">
                #{fileIndex + 1} {item.name || ""}
              </span>
              <div className={previewFitMode === "scroll" ? "w-max" : undefined}>
                <div
                  ref={(el) => {
                    if (setRawSlicePreviewRef) setRawSlicePreviewRef(fileIndex, el);
                    else if (fileIndex === 0 && rawSlicePreviewRef) rawSlicePreviewRef.current = el;
                  }}
                  className="relative inline-block touch-none"
                  onPointerMove={(e) => handleRawSlicePreviewPointerMove?.(e, fileIndex)}
                  onPointerUp={() => {
                    if (customDragState?.fileIndex === fileIndex) setCustomDragState?.(null);
                    else setCustomDragCutIndex?.(null);
                    sortCustomCutsForFile?.(fileIndex);
                  }}
                  onPointerCancel={() => {
                    if (customDragState?.fileIndex === fileIndex) setCustomDragState?.(null);
                    else setCustomDragCutIndex?.(null);
                    sortCustomCutsForFile?.(fileIndex);
                  }}
                  onClick={(e) => {
                    if (sliceMode !== "custom" || customDragState != null) return;
                    const ratio = resolveCutRatioAtClientX?.(e.clientX, fileIndex);
                    if (ratio == null) return;
                    addCustomCutAtRatio(ratio, fileIndex);
                  }}
                >
                  <img
                    src={item.url}
                    alt={tDevUpload("rawSlicePreviewAlt").replace("{n}", String(fileIndex + 1))}
                    draggable={false}
                    className={
                      previewFitMode === "fit"
                        ? "block w-full h-auto max-w-full"
                        : "block w-auto max-w-none"
                    }
                    style={previewFitMode === "scroll" ? { height: previewHeight } : undefined}
                  />
                  {fileIntervals.map(([start, end], idx) => (
                    <span
                      key={`badge-${fileIndex}-${idx}`}
                      className="absolute -translate-x-1/2 top-1.5 text-[11px] font-bold text-white bg-slate-900/75 px-1.5 py-0.5 rounded-none pointer-events-none"
                      style={{ left: `${((start + end) / 2) * 100}%` }}
                    >
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                  ))}
                  {sliceMode === "custom"
                    ? fileCuts.map((ratio, cutIndex) => (
                        <div
                          key={`handle-${fileIndex}-${cutIndex}-${ratio.toFixed(4)}`}
                          role="presentation"
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            setCustomDragState?.({ fileIndex, cutIndex });
                            e.currentTarget.setPointerCapture(e.pointerId);
                          }}
                          onDoubleClick={(e) => {
                            e.stopPropagation();
                            removeCustomCutAt(cutIndex, fileIndex);
                          }}
                          className="absolute top-0 bottom-0 w-[14px] -ml-[7px] cursor-ew-resize flex justify-center"
                          style={{ left: `${ratio * 100}%` }}
                        >
                          <span className="w-[3px] h-full bg-red-500 shadow-[0_0_0_1px_rgba(255,255,255,0.35)]" />
                        </div>
                      ))
                    : fileBoundaryRatios.map((ratio) => (
                        <div
                          key={`bound-${fileIndex}-${ratio.toFixed(5)}`}
                          className="absolute top-0 bottom-0 w-0.5 -ml-px bg-sky-400/[0.85] pointer-events-none"
                          style={{ left: `${ratio * 100}%` }}
                        />
                      ))}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
