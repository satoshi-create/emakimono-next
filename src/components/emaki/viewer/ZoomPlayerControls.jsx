/**
 * ZoomPlayerControls.jsx — ズームレイヤーのプレイヤー操作 UI。
 *
 * 縦画面上部プレイヤーバー、縦画面ショート UI（トースト・右端アクション・下端タイトル）、
 * 下部ズーム・再生操作バー、画面最下部の進捗バーを描画する。
 * ZoomLayer からクラス名・インラインスタイル・props を変更せずに切り出した純粋な表示コンポーネント。
 */
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBookOpen,
  faEye,
  faEyeSlash,
  faList,
  faPause,
  faPlay,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import ViewerActionRail from "./ViewerActionRail";

// =============================================================================
// デバッグスイッチ（検証完了後は false にして一括停止）
// =============================================================================
const DEBUG_ZOOM_PAN_SYNC = false;

function logDebug(tag, ...args) {
  if (!DEBUG_ZOOM_PAN_SYNC) return;
  const time = performance.now().toFixed(1);
  console.log(`%c[${time}ms][${tag}]`, "color: #3b82f6; font-weight: bold;", ...args);
}

const ZoomPlayerControls = ({
  t,
  zoomMessages,
  isShortUI,
  isPortrait = false,
  isCleanMode,
  setIsCleanMode,
  isZoomPlaying,
  onToggleZoomPlay,
  resetZoom,
  zoomIn,
  zoomOut,
  showHint,
  safeScale,
  onCapture,
  stripRef,
  data,
  trackShortAction,
  shortState,
  shortProgress,
  shortSavedHintVisible,
  shortShareUnsupported,
  canShareShortFile,
  handleShareShortVideo,
  handleSaveShortVideo,
  handleDismissShortVideo,
  handleGenerateShortVideo,
  sceneLikeIndex,
  sceneLikeChapter,
  sceneShareUrl,
  sceneShareTitle,
  workTitle,
  sceneHeading,
  onOpenCommentary,
  onOpenSectionIndexModal,
  showSectionIndex,
  isCommentaryExpanded,
  zoomProgress,
  isLtr,
  onAskAi,
  isAskingAi,
  askAiToast,
  pendingAskAiPrompt,
  copyPendingPrompt,
}) => {
  const showShortVerticalRail = isShortUI && !isCleanMode;
  const hasBottomInlineActions = Boolean(
    onOpenCommentary || (showSectionIndex && onOpenSectionIndexModal)
  );
  const bottomTitleMaxClass = showShortVerticalRail
    ? hasBottomInlineActions
      ? "max-w-[calc(100%-4.5rem)]"
      : "max-w-[calc(100%-3rem)]"
    : "max-w-full";

  // ---------------------------------------------------------------------------
  // [フロー 4] キャプチャボタン押下ハンドラ（デバッグ計測付き）
  // ---------------------------------------------------------------------------
  const handleCaptureClick = () => {
    trackShortAction("capture");
    if (stripRef?.current) {
      const rect = stripRef.current.getBoundingClientRect();
      const imgs = Array.from(stripRef.current.querySelectorAll("img[data-scene-index]"));
      logDebug("CaptureTriggered", {
        stripRect: { left: rect.left.toFixed(1), width: rect.width.toFixed(1) },
        renderedImages: imgs.map((img) => ({
          sceneIndex: img.dataset.sceneIndex,
          rectLeft: img.getBoundingClientRect().left.toFixed(1),
          rectWidth: img.getBoundingClientRect().width.toFixed(1),
        })),
      });
    }
    // 切り出しは常にポラロイドモーダル（"polaroid" モード）で開く
    if (onCapture) onCapture("polaroid");
  };

  // 右端縦積みバー: 現在のシーンURL＋タイトルを共有（ネイティブ共有→不可時はコピー）
  const handleShareScene = async () => {
    trackShortAction("share");
    const url =
      sceneShareUrl ||
      (typeof window !== "undefined" ? window.location.href : "");
    const shareTitleText = sceneShareTitle || workTitle || "";
    if (!url) return;
    try {
      if (
        typeof navigator !== "undefined" &&
        typeof navigator.share === "function"
      ) {
        await navigator.share({
          title: shareTitleText,
          text: shareTitleText,
          url,
        });
        return;
      }
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(
          shareTitleText ? `${shareTitleText}\n${url}` : url
        );
      }
    } catch (err) {
      if (err?.name !== "AbortError") {
        console.error("[ZoomLayer] Share failed:", err);
      }
    }
  };

  // 縦積みバー（isShortUI）とデスクトップ下部バー（横並び）で共有するアクション定義
  const actionRailProps = {
    sceneLikeIndex,
    titleen: data?.titleen,
    title: data?.title,
    likeChapter: sceneLikeChapter,
    onCapture: onCapture ? handleCaptureClick : undefined,
    onGenerateShort: () => {
      trackShortAction("short_video");
      handleGenerateShortVideo();
    },
    onShare: handleShareScene,
    onAskAi: onAskAi
      ? () => {
          trackShortAction("ask_ai");
          onAskAi();
        }
      : undefined,
    isAskingAi,
    isGeneratingShort: shortState === "generating",
    labels: {
      like: zoomMessages.likeShort || "Like",
      capture: zoomMessages.captureShort || "Crop",
      short: zoomMessages.shortVideo || "Short",
      share: zoomMessages.shareShort || "Share",
      askAi: zoomMessages.askAi || "Ask AI",
      askAiGenerating: zoomMessages.askAiGenerating || "Preparing",
    },
  };

  return (
    <>
      {/* スマホ縦・ライブ対話モード: 復帰ボタンのみ */}
      {isPortrait && isCleanMode && (
        <div
          className="pointer-events-auto absolute left-3 top-3 z-[70] flex items-center"
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-white/25 bg-black/60 px-3 text-xs font-medium leading-none text-white backdrop-blur-xs transition-transform duration-150 active:scale-95"
            onClick={() => setIsCleanMode(false)}
            aria-label={zoomMessages.cleanModeExit}
            title={zoomMessages.cleanModeExit}
            aria-pressed
          >
            <FontAwesomeIcon icon={faEye} />
            <span>{zoomMessages.cleanModeExit}</span>
          </button>
        </div>
      )}

      {/* 縦画面ズーム: 上部プレイヤーバー（閉じる・自動再生・クリーン表示） */}
      {isShortUI && (!isCleanMode || !isPortrait) && (
        <div
          className="absolute top-3 left-3 z-[70] flex items-center gap-2 pointer-events-auto"
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border-none bg-black/45 text-[0.95rem] leading-none text-white backdrop-blur-xs cursor-pointer transition-transform duration-150 active:scale-95"
            onClick={resetZoom}
            aria-label="Reset zoom"
            title={t("viewer.zoomResetTitle")}
          >
            <FontAwesomeIcon icon={faXmark} />
          </button>
          <button
            type="button"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border-none bg-black/45 text-[0.9rem] leading-none text-white backdrop-blur-xs cursor-pointer transition-transform duration-150 active:scale-95"
            onClick={onToggleZoomPlay}
            aria-label={
              isZoomPlaying ? zoomMessages.pauseAutoPlay : zoomMessages.autoPlay
            }
            title={
              isZoomPlaying ? zoomMessages.pauseAutoPlay : zoomMessages.autoPlay
            }
            aria-pressed={Boolean(isZoomPlaying)}
          >
            <FontAwesomeIcon icon={isZoomPlaying ? faPause : faPlay} />
          </button>
          <button
            type="button"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full border-none bg-black/45 text-[0.95rem] leading-none text-white backdrop-blur-xs cursor-pointer transition-transform duration-150 active:scale-95"
            onClick={() => setIsCleanMode((v) => !v)}
            aria-label={
              isCleanMode ? zoomMessages.cleanModeExit : zoomMessages.cleanMode
            }
            title={
              isCleanMode ? zoomMessages.cleanModeExit : zoomMessages.cleanMode
            }
            aria-pressed={isCleanMode}
          >
            <FontAwesomeIcon icon={isCleanMode ? faEyeSlash : faEye} />
          </button>
        </div>
      )}

      {/* 横画面・デスクトップ: 左上クリーン表示トグル（縦画面と同デザイン） */}
      {!isShortUI && (
        <div
          className="pointer-events-auto absolute left-3 top-3 z-[70] flex items-center"
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border-none bg-black/45 text-[0.95rem] leading-none text-white backdrop-blur-xs transition-transform duration-150 active:scale-95"
            onClick={() => setIsCleanMode((v) => !v)}
            aria-label={
              isCleanMode ? zoomMessages.cleanModeExit : zoomMessages.cleanMode
            }
            title={
              isCleanMode ? zoomMessages.cleanModeExit : zoomMessages.cleanMode
            }
            aria-pressed={isCleanMode}
          >
            <FontAwesomeIcon icon={isCleanMode ? faEyeSlash : faEye} />
          </button>
        </div>
      )}

      {/* 縦画面ズーム: 上部中央のコンパクトなピルトースト（生成中 → 準備完了） */}
      {shortState !== "idle" && (
        <div
          className="pointer-events-auto absolute left-1/2 top-14 z-[75] flex w-max max-w-[92vw] -translate-x-1/2 items-center gap-2 rounded-2xl border border-white/15 bg-black/70 px-4 py-2.5 text-[11px] font-semibold leading-none text-white shadow-[0_2px_10px_rgba(0,0,0,0.35)] backdrop-blur-xs"
          role="status"
          aria-live="polite"
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
        >
          {shortState === "generating" && (
            <>
              <span aria-hidden="true">🎬</span>
              <span className="whitespace-nowrap text-white/90">
                {zoomMessages.shortVideoGenerating || "Generating video"} {shortProgress}%
              </span>
            </>
          )}
          {shortState === "ready" && (
            <>
              <span aria-hidden="true">✅</span>
              {shortSavedHintVisible ? (
                // 縦1文字ずつ折り返されないよう、幅の下限を与えて2行以内に収める短文のみ表示
                <span className="min-w-[9rem] max-w-[15rem] text-left text-[11px] font-medium leading-snug text-white/90">
                  {shortShareUnsupported
                    ? zoomMessages.shortVideoShareFailed ||
                      "Saved to device because direct sharing is unsupported."
                    : zoomMessages.shortVideoSaved ||
                      "Video saved to your device"}
                </span>
              ) : (
                <span className="whitespace-nowrap">
                  {zoomMessages.shortVideoReady || "Ready!"}
                </span>
              )}
              {!shortSavedHintVisible && canShareShortFile && (
                <button
                  type="button"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/20 bg-white/15 px-2.5 py-1 text-[11px] font-bold leading-none text-white transition-transform duration-150 active:scale-95"
                  onClick={() => {
                    trackShortAction("short_share");
                    handleShareShortVideo();
                  }}
                >
                  <span aria-hidden="true">📤</span>
                  <span className="whitespace-nowrap">
                    {zoomMessages.shortVideoShare || "Share"}
                  </span>
                </button>
              )}
              <button
                type="button"
                className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-white/20 bg-white/15 px-2.5 py-1 text-[11px] font-bold leading-none text-white transition-transform duration-150 active:scale-95"
                onClick={() => {
                  trackShortAction("save");
                  handleSaveShortVideo();
                }}
                aria-label={zoomMessages.shortVideoSave || "Save"}
                title={zoomMessages.shortVideoSave || "Save"}
              >
                <span aria-hidden="true">⬇️</span>
                {!shortSavedHintVisible && (
                  <span className="whitespace-nowrap">
                    {zoomMessages.shortVideoSave || "Save"}
                  </span>
                )}
              </button>
              <button
                type="button"
                className="inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-full border-none bg-transparent p-0 text-[13px] leading-none text-white/80"
                onClick={handleDismissShortVideo}
                aria-label={zoomMessages.shortVideoClose || "Close"}
                title={zoomMessages.shortVideoClose || "Close"}
              >
                ×
              </button>
            </>
          )}
          {shortState === "error" && (
            <>
              <span className="whitespace-nowrap text-white/90">
                {zoomMessages.shortVideoError || "Video generation failed"}
              </span>
              <button
                type="button"
                className="inline-flex h-5 w-5 cursor-pointer items-center justify-center rounded-full border-none bg-transparent p-0 text-[13px] leading-none text-white/80"
                onClick={handleDismissShortVideo}
                aria-label={zoomMessages.shortVideoClose || "Close"}
                title={zoomMessages.shortVideoClose || "Close"}
              >
                ×
              </button>
            </>
          )}
        </div>
      )}

      {/* 縦画面ズーム: 「AIに聞く」の軽量トースト */}
      {askAiToast && (
        <div
          className={`${
            pendingAskAiPrompt ? "pointer-events-auto" : "pointer-events-none"
          } absolute left-1/2 top-[6.25rem] z-[75] flex w-max max-w-[92vw] -translate-x-1/2 items-center gap-2 rounded-2xl border border-white/15 bg-black/70 px-4 py-2.5 text-[11px] font-semibold leading-none text-white shadow-[0_2px_10px_rgba(0,0,0,0.35)] backdrop-blur-xs`}
          role="status"
          aria-live="polite"
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
        >
          <span className="text-white/90">{askAiToast}</span>
          {pendingAskAiPrompt && copyPendingPrompt && (
            <button
              type="button"
              className="pointer-events-auto inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-full border border-white/20 bg-white/15 px-2.5 py-1 text-[11px] font-bold leading-none text-white transition-transform duration-150 active:scale-95"
              onClick={copyPendingPrompt}
              onMouseDown={(e) => e.stopPropagation()}
              onTouchStart={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
              aria-label={zoomMessages.askAiCopyPrompt || "Copy prompt"}
              title={zoomMessages.askAiCopyPrompt || "Copy prompt"}
            >
              {zoomMessages.askAiCopyPrompt || "Copy prompt"}
            </button>
          )}
        </div>
      )}

      {/* 縦画面ズーム（スマホ縦・横）: 従来通り右端の縦積みアクション */}
      {!isCleanMode && isShortUI && (
        <ViewerActionRail variant="short" {...actionRailProps} />
      )}

      {!isShortUI && !isCleanMode && (
        <div
          className="absolute bottom-[calc(1rem+env(safe-area-inset-bottom,0px))] left-1/2 z-[70] flex -translate-x-1/2 items-center gap-1 rounded-[var(--radius-control,6px)] bg-[var(--clr-surface)] p-1 [font-family:var(--font-ui)] shadow-[0_1px_4px_rgb(0_0_0_/_12%)] pointer-events-auto"
          onMouseDown={(e) => e.stopPropagation()}
          onTouchStart={(e) => e.stopPropagation()}
          onPointerDown={(e) => e.stopPropagation()}
        >
          {showHint && (
            <div className="pointer-events-none absolute bottom-[calc(100%+10px)] left-1/2 z-[2] -translate-x-1/2 whitespace-nowrap bg-[rgba(30,30,30,0.88)] px-3 py-1.5 text-[0.78rem] text-white shadow-[0_2px_10px_rgba(0,0,0,0.25)] [animation:zoomHintFadeInOut_3.2s_ease_forwards]">
              {t("viewer.zoomWheelHint")}
            </div>
          )}
          {/* ズームアウトボタン */}
          <button
            type="button"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--radius-control,6px)] border-none bg-transparent text-[1.1rem] leading-none text-[var(--clr-text)] hover:bg-[var(--clr-accent)] hover:text-white"
            onClick={zoomOut}
            aria-label="Zoom out"
            title={t("viewer.zoomOutTitle")}
          >
            −
          </button>
          {/* 現在の倍率表示（%） */}
          <span
            className="min-w-[2.5rem] text-center text-[0.75rem] text-[var(--clr-text-muted)]"
            title={t("viewer.zoomWheelHint")}
            style={{ cursor: "help" }}
          >
            {Math.round(safeScale * 100)}%
          </span>
          {/* ズームインボタン */}
          <button
            type="button"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--radius-control,6px)] border-none bg-transparent text-[1.1rem] leading-none text-[var(--clr-text)] hover:bg-[var(--clr-accent)] hover:text-white"
            onClick={zoomIn}
            aria-label="Zoom in"
            title={t("viewer.zoomInTitle")}
          >
            ＋
          </button>
          {/* デスクトップズーム: アクション（いいね / 切り出し / ショート / 共有 / AIに聞く）を横並びで統合 */}
          {!isCleanMode && (
            <>
              <span
                aria-hidden="true"
                className="mx-0.5 h-5 w-px shrink-0 bg-[rgba(0,0,0,0.12)]"
              />
              <ViewerActionRail variant="horizontal" {...actionRailProps} />
            </>
          )}
          <span
            aria-hidden="true"
            className="mx-0.5 h-5 w-px shrink-0 bg-black/10"
          />
          <button
            type="button"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[var(--radius-control,6px)] border-none bg-transparent text-[1.1rem] leading-none text-[var(--clr-text)] hover:bg-[var(--clr-accent)] hover:text-white"
            onClick={resetZoom}
            aria-label="Reset zoom"
            title={t("viewer.zoomResetTitle")}
          >
            ×
          </button>
        </div>
      )}

      {/* 縦画面ズーム: 下端の黒グラデーション上にタイトル＋解説ピル＋章見出しを重ねる */}
      {isShortUI && !isCleanMode && (workTitle || sceneHeading || onOpenCommentary || (showSectionIndex && onOpenSectionIndexModal)) && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[55] bg-gradient-to-t from-black/75 via-black/35 to-transparent px-3.5 pb-4 pt-12 [@media(max-height:450px)]:pb-3 [@media(max-height:450px)]:pt-8">
          <div className={`${bottomTitleMaxClass} text-white drop-shadow-sm`}>
            <div className="flex items-start gap-2">
              {workTitle ? (
                <p className="m-0 min-w-0 flex-1 break-words text-sm font-bold leading-tight line-clamp-2">
                  {workTitle}
                </p>
              ) : null}
              {onOpenCommentary ? (
                <button
                  type="button"
                  className="pointer-events-auto inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border border-white/25 bg-white/20 px-2.5 py-1 text-[11px] font-semibold leading-none text-white backdrop-blur-xs transition-transform duration-150 active:scale-95"
                  onClick={() => {
                    trackShortAction("commentary");
                    onOpenCommentary();
                  }}
                  onMouseDown={(e) => e.stopPropagation()}
                  onTouchStart={(e) => e.stopPropagation()}
                  onPointerDown={(e) => e.stopPropagation()}
                  aria-label={zoomMessages.commentaryShort || "Commentary"}
                  title={zoomMessages.commentaryShort || "Commentary"}
                >
                  <FontAwesomeIcon icon={faBookOpen} className="text-[11px]" />
                  <span>{zoomMessages.commentaryShort || "Commentary"}</span>
                </button>
              ) : null}
              {showSectionIndex && onOpenSectionIndexModal ? (
                <button
                  type="button"
                  className="pointer-events-auto inline-flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-white/20 text-[11px] leading-none text-white backdrop-blur-xs transition-transform duration-150 active:scale-95"
                  onClick={() => {
                    trackShortAction("section_index");
                    onOpenSectionIndexModal();
                  }}
                  onMouseDown={(e) => e.stopPropagation()}
                  onTouchStart={(e) => e.stopPropagation()}
                  onPointerDown={(e) => e.stopPropagation()}
                  aria-label={zoomMessages.sectionIndexShort || "Index"}
                  title={zoomMessages.sectionIndexShort || "Index"}
                >
                  <FontAwesomeIcon icon={faList} className="text-[11px]" />
                </button>
              ) : null}
            </div>
            {sceneHeading && !isCommentaryExpanded ? (
              <p className="m-0 mt-1.5 max-w-full text-xs leading-snug text-white/90 line-clamp-2 [@media(max-height:450px)]:mt-1">
                {sceneHeading}
              </p>
            ) : null}
          </div>
        </div>
      )}

      {/* 画面最下部: 絵巻全体のスクロール進捗（panX 可動域に対する現在位置） */}
      {!isCleanMode && zoomProgress != null && (
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 z-[75] h-[2.5px] bg-black/10"
          role="progressbar"
          aria-label={zoomMessages.progressLabel || "Position"}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(zoomProgress * 100)}
        >
          <div
            className={`absolute inset-y-0 bg-[var(--clr-accent)] ${
              isLtr ? "left-0" : "right-0"
            }`}
            style={{ width: `${Math.max(2, zoomProgress * 100)}%` }}
          />
        </div>
      )}
    </>
  );
};

export default ZoomPlayerControls;
