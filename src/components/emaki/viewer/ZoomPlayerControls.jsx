/**
 * ZoomPlayerControls.jsx — ズームレイヤーのプレイヤー操作 UI。
 *
 * 上部プレイヤーバー（縦/デスクトップ共通）、ショート UI（トースト・右端アクション）、
 * 下端グラデーション（タイトル・解説・デスクトップはズーム＋横アクション）、進捗バーを描画する。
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
  isDesktopLandscapeZoom = false,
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
  const showShortVerticalRail =
    isShortUI && !isDesktopLandscapeZoom && !isCleanMode;
  const hasBottomInlineActions = Boolean(
    onOpenCommentary || (showSectionIndex && onOpenSectionIndexModal)
  );
  const bottomTitleMaxClass = showShortVerticalRail
    ? hasBottomInlineActions
      ? "max-w-[calc(100%-4.5rem)]"
      : "max-w-[calc(100%-3rem)]"
    : "max-w-full";
  const showBottomChrome =
    !isCleanMode &&
    (isShortUI
      ? workTitle ||
        sceneHeading ||
        onOpenCommentary ||
        (showSectionIndex && onOpenSectionIndexModal)
      : true);
  const zoomOverlayBtnClass =
    "inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border-none bg-white/15 text-[1.1rem] leading-none text-white backdrop-blur-xs transition-transform duration-150 hover:bg-white/25 active:scale-95";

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
      {/* ズーム: 上部プレイヤーバー（閉じる・自動再生・クリーン表示）— 縦/デスクトップ共通 */}
      <div
        className="pointer-events-auto absolute left-3 top-3 z-[70] flex items-center gap-2"
        onMouseDown={(e) => e.stopPropagation()}
        onTouchStart={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border-none bg-black/45 text-[0.95rem] leading-none text-white backdrop-blur-xs transition-transform duration-150 active:scale-95"
          onClick={resetZoom}
          aria-label="Reset zoom"
          title={t("viewer.zoomResetTitle")}
        >
          <FontAwesomeIcon icon={faXmark} />
        </button>
        <button
          type="button"
          className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border-none bg-black/45 text-[0.9rem] leading-none text-white backdrop-blur-xs transition-transform duration-150 active:scale-95"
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
      {showShortVerticalRail && (
        <ViewerActionRail variant="short" {...actionRailProps} />
      )}

      {/* 下端グラデーション: タイトル行＋（デスクトップ横はズーム／アクション同列）＋段見出し */}
      {showBottomChrome && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[55] bg-gradient-to-t from-black/75 via-black/35 to-transparent px-3.5 pb-11 pt-12 [@media(max-height:450px)]:pb-9 [@media(max-height:450px)]:pt-8">
          <div
            className={
              isDesktopLandscapeZoom
                ? "flex flex-wrap items-start justify-between gap-x-3 gap-y-2"
                : "flex items-start justify-between gap-3"
            }
          >
            <div
              className={`min-w-0 text-white drop-shadow-sm ${
                isDesktopLandscapeZoom ? "flex-1" : `flex-1 ${bottomTitleMaxClass}`
              }`}
            >
              <div className="flex items-start gap-2">
                {workTitle ? (
                  <p className="m-0 min-w-0 break-words text-sm font-bold leading-tight line-clamp-2">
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
              {!isDesktopLandscapeZoom &&
              sceneHeading &&
              !isCommentaryExpanded ? (
                <p className="m-0 mt-1.5 max-w-full text-xs leading-snug text-white/90 line-clamp-2 [@media(max-height:450px)]:mt-1">
                  {sceneHeading}
                </p>
              ) : null}
            </div>
            {isDesktopLandscapeZoom ? (
              <div
                className="pointer-events-auto absolute bottom-3 left-1/2 z-[60] flex max-w-full shrink-0 -translate-x-1/2 items-center"
                onMouseDown={(e) => e.stopPropagation()}
                onTouchStart={(e) => e.stopPropagation()}
                onPointerDown={(e) => e.stopPropagation()}
              >
                <ViewerActionRail
                  variant="horizontal-overlay"
                  {...actionRailProps}
                />
              </div>
            ) : null}
          </div>
          {isDesktopLandscapeZoom && sceneHeading && !isCommentaryExpanded ? (
            <p className="m-0 mt-1.5 max-w-full text-xs leading-snug text-white/90 line-clamp-2 drop-shadow-sm [@media(max-height:450px)]:mt-1">
              {sceneHeading}
            </p>
          ) : null}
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
