/**
 * =============================================================================
 * ZoomLayer.jsx — ズーム＆パンの兄弟オーバーレイ
 * =============================================================================
 * 
 * 【アーキテクチャ上の位置付け】
 * <article>（通常横スクロール）の兄弟要素として entry-container 直下に絶対配置される。
 * ビューポート中央付近のスライス帯（前後スライス）を拡大レンダリングし、
 * pointer / wheel / Escape イベントは useEmakiZoomPan 側で捕捉して背景への透過を遮断する。
 *
 * 【主要 Ref の役割】
 * - stageRef: 表示領域（ビューポート実寸）の測定用
 * - stripRef: スライス帯（コンテンツ実寸・現在の transform 適用先）の測定用
 * - data-zoom-strip="true": useEmakiZoomBridge からの DOM 1点サンプリング用識別子
 */
import { useTranslation } from "next-i18next";
import jaMessages from "../../../../messages/ja.json";
import enMessages from "../../../../messages/en.json";
import zhHansMessages from "../../../../messages/zh-Hans.json";
import esMessages from "../../../../messages/es.json";
import frMessages from "../../../../messages/fr.json";
import koMessages from "../../../../messages/ko.json";

const ZOOM_MESSAGE_BUNDLES = {
  ja: jaMessages,
  en: enMessages,
  "zh-Hans": zhHansMessages,
  es: esMessages,
  fr: frMessages,
  ko: koMessages,
};

function resolveZoomMessageBundle(language) {
  const raw = String(language || "ja").trim();
  if (ZOOM_MESSAGE_BUNDLES[raw]) return ZOOM_MESSAGE_BUNDLES[raw];
  if (raw.startsWith("zh")) return ZOOM_MESSAGE_BUNDLES["zh-Hans"];
  const two = raw.slice(0, 2);
  if (ZOOM_MESSAGE_BUNDLES[two]) return ZOOM_MESSAGE_BUNDLES[two];
  return enMessages;
}
import { useEffect, useMemo, useState, useRef } from "react";
import { ALL_QUIZZES, findQuizForScrollKey } from "@/data/quiz/index";
import {
  usePanoramaSpots,
  mapPanoramaSpotsToStrip,
  resolveStripBoundsForSlices,
} from "@/hooks/emaki/usePanoramaSpots";
import SpotPins from "./SpotPins";
import ZoomPlayerControls from "./ZoomPlayerControls";
import SpotEditLayer from "./spotPins/SpotEditLayer";
import { resolveScrollSpotConfig } from "./spotPins/resolveScrollSpotConfig";
import { useSpotEditQueryMode } from "@/hooks/emaki/useSpotEditQueryMode";
import { useZoomShortVideo } from "./useZoomShortVideo";
import { useZoomAskAi } from "./useZoomAskAi";
import {
  trackZoomShortAction,
  trackZoomShortView,
} from "@/libs/api/measurementUtils";

// =============================================================================
// デバッグスイッチ（検証完了後は false にして一括停止）
// =============================================================================
const DEBUG_ZOOM_PAN_SYNC = false;

function logDebug(tag, ...args) {
  if (!DEBUG_ZOOM_PAN_SYNC) return;
  const time = performance.now().toFixed(1);
  console.log(`%c[${time}ms][${tag}]`, "color: #3b82f6; font-weight: bold;", ...args);
}

// =============================================================================
// クイズジャンプ検証用デバッグ（検証完了後は false にして一括停止）
// ※ ショート動画生成のデバッグは useZoomShortVideo.js 側へ移動済み
// =============================================================================
const DEBUG_QUIZ_JUMP_VERIFY = false;

function logJumpVerify(tag, payload) {
  if (!DEBUG_QUIZ_JUMP_VERIFY) return;
  const time = performance.now().toFixed(1);
  console.log(
    `%c[${time}ms][${tag}]`,
    "color: #ef4444; font-weight: bold;",
    JSON.stringify(payload)
  );
}

const ZoomLayer = ({
  isZoomed,
  scale,
  panX,
  panY,
  zoomRef,
  stageRef,
  stripRef,
  containerRef = null,
  zoomIn,
  zoomOut,
  resetZoom,
  onCapture,
  handlers,
  slices = [],
  // 中心スライスの key（＝絵巻 index）。eager 読み込みの判定に使う
  centerKey,
  data,
  ebikiPickerEnabled = false,
  onSelectSpot,
  selectedSpotId,
  isLtr = false,
  orientation = "",
  isMobileLandscape = false,
  isZoomPlaying = false,
  onToggleZoomPlay,
  onOpenCommentary,
  onOpenSectionIndexModal = null,
  showSectionIndex = true,
  workTitle = "",
  sceneHeading = "",
  // 解説パネル（コメンタリーバー）が開いているか。
  // 開いている間は段タイトルがパネル側ヘッダーに表示されるため、下部キャプションでは重複表示しない。
  isCommentaryExpanded = false,
  // 縦画面ズーム右端バー: コメンタリーバーと同一のシーン単位いいね／共有データ
  sceneLikeIndex = null,
  sceneLikeChapter = "",
  sceneShareTitle = "",
  sceneShareUrl = "",
}) => {
  const { t, i18n } = useTranslation("common");
  const locale = (i18n?.language || "ja").slice(0, 2);
  const zoomMessages =
    resolveZoomMessageBundle(i18n?.language).zoomLayer ?? enMessages.zoomLayer ?? {};
  const isPortrait = orientation === "portrait";
  // 縦画面またはスマホ横画面（<=767px）でショート動画風 UI を表示する
  const isShortUI = isPortrait || isMobileLandscape;
  // 縦画面ショートUIの右端アクション等を計測（gtag 側の isGtagEnabled ガードは維持）
  const trackShortAction = (action) => {
    if (!isShortUI) return;
    trackZoomShortAction(
      data?.titleen,
      action,
      typeof sceneLikeIndex === "number" ? sceneLikeIndex : null,
    );
  };
  const stripClassName = [
    "flex items-center h-full w-max flex-none origin-center antialiased",
    isLtr ? "flex-row" : "flex-row-reverse",
    "data-[animate-transition=true]:[transition:transform_0.55s_cubic-bezier(0.22,1,0.36,1)]",
  ].join(" ");
  const { isEditSpotsMode } = useSpotEditQueryMode();

  // [1] 状態管理 (State)
  const [showHint, setShowHint] = useState(true);
  // SNSショート風クリーン表示（画面録画向け）: ON の間は他の操作 UI を隠す
  const [isCleanMode, setIsCleanMode] = useState(false);
  const skipCleanModeDispatchRef = useRef(false);
  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const onExternalCleanMode = (e) => {
      const clean = Boolean(e?.detail?.clean);
      skipCleanModeDispatchRef.current = true;
      setIsCleanMode(clean);
    };
    window.addEventListener("emaki:zoom-clean-mode", onExternalCleanMode);
    return () => {
      window.removeEventListener("emaki:zoom-clean-mode", onExternalCleanMode);
      window.dispatchEvent(
        new CustomEvent("emaki:zoom-clean-mode", {
          detail: { clean: false },
        })
      );
    };
  }, []);
  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    if (skipCleanModeDispatchRef.current) {
      skipCleanModeDispatchRef.current = false;
      return undefined;
    }
    window.dispatchEvent(
      new CustomEvent("emaki:zoom-clean-mode", {
        detail: { clean: isCleanMode },
      })
    );
    return undefined;
  }, [isCleanMode]);
  useEffect(() => {
    if (isZoomed) return;
    if (isPortrait) return;
    setIsCleanMode(false);
  }, [isZoomed, isPortrait]);
  const prevTransformRef = useRef({ scale: null, panX: null, panY: null });
  const shortViewTrackedRef = useRef(false);

  // [1.5] ワンタップ9:16ショート動画（ポラロイドを挟まないパターンA導線）
  // 状態・AbortController・Blobライフサイクル・生成／共有／保存は
  // useZoomShortVideo に集約し、ここでは View 用の値だけを受け取る。
  // 動画ファイル直接共有（Web Share API Level 2）の対応可否。
  // 判定は生成結果に依存させず、動画 Blob 相当のダミーで一度だけ行う。
  // PCブラウザ・ローカルHTTP（非HTTPS）開発環境では false になり、
  // 「自動保存＋短文トースト」の導線へ切り替える。
  // MP4 / WebM の双方を probe する（端末により受理する MIME が異なるため）。
  const canShareShortFile = useMemo(() => {
    if (typeof navigator === "undefined") return false;
    if (typeof navigator.share !== "function") return false;
    if (typeof navigator.canShare !== "function") return false;
    if (typeof File !== "function") return false;
    try {
      const probes = [
        { type: "video/mp4", name: "probe.mp4" },
        { type: "video/webm", name: "probe.webm" },
      ];
      return probes.some(({ type, name }) => {
        const probe = new File([new Blob(["probe"], { type })], name, { type });
        return navigator.canShare({ files: [probe] });
      });
    } catch {
      return false;
    }
  }, []);

  const {
    shortState,
    shortProgress,
    shortShareUnsupported,
    shortSavedHintVisible,
    handleGenerateShortVideo,
    handleDismissShortVideo,
    handleShareShortVideo,
    handleSaveShortVideo,
  } = useZoomShortVideo({
    stageRef,
    stripRef,
    slices,
    data,
    workTitle,
    sceneHeading,
    isLtr,
    isZoomed,
    canShareShortFile,
  });

  // 表示中の範囲を画像化＋質問プロンプト生成して OS 共有シートへ渡す「AIに聞く」
  const { askAi, isAskingAi, askAiToast, pendingAskAiPrompt, copyPendingPrompt } = useZoomAskAi({
    stageRef,
    stripRef,
    containerRef,
    sceneIndex: sceneLikeIndex,
    workTitle,
    sceneHeading,
    isZoomed,
    locale,
    askMessages: zoomMessages,
  });

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    window.dispatchEvent(
      new CustomEvent("emaki:zoom-ask-ai-busy", {
        detail: { busy: isAskingAi },
      })
    );
    return undefined;
  }, [isAskingAi]);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const onRequest = (e) => {
      const detail = e?.detail || {};
      if (!isZoomed && !detail.fromPortrait) return;
      askAi({
        promptOverride: detail.prompt,
        sceneIndex: detail.sceneIndex,
      });
    };
    window.addEventListener("emaki:zoom-ask-ai-request", onRequest);
    return () =>
      window.removeEventListener("emaki:zoom-ask-ai-request", onRequest);
  }, [isZoomed, askAi]);

  // 縦画面ショートUIの表示をズームセッションごとに1回だけ計測
  useEffect(() => {
    if (!isZoomed) {
      shortViewTrackedRef.current = false;
      return;
    }
    if (!isShortUI || shortViewTrackedRef.current) return;
    shortViewTrackedRef.current = true;
    trackZoomShortView(
      data?.titleen,
      typeof sceneLikeIndex === "number" ? sceneLikeIndex : null,
    );
  }, [isZoomed, isShortUI, data?.titleen, sceneLikeIndex]);

  const stopIfSpotLikeControl = (e) => {
    if (e.target?.closest?.("button")) {
      e.stopPropagation();
    }
  };

  // コメンタリーバー内起点の pointer はパン開始しない（兄弟オーバーレイ経由の保険）
  const guardedHandlers = useMemo(() => {
    if (!handlers) return handlers;
    const skipIfBar = (fn) => (e) => {
      if (e?.target?.closest?.("[data-commentary-bar]")) return;
      return fn?.(e);
    };
    return {
      ...handlers,
      onPointerDown: skipIfBar(handlers.onPointerDown),
      onPointerMove: skipIfBar(handlers.onPointerMove),
      onPointerUp: skipIfBar(handlers.onPointerUp),
      onPointerCancel: skipIfBar(handlers.onPointerCancel),
    };
  }, [handlers]);

  // [2] 同期・副作用 (Effects)
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowHint(false);
    }, 3200);
    return () => clearTimeout(timer);
  }, []);

  // [3] パノラマ座標写像 (Pure Logic)
  const quizQuestions = useMemo(() => {
    const quizDef = findQuizForScrollKey(data, ALL_QUIZZES);
    return Boolean(quizDef) && quizDef?.questions ? quizDef.questions : [];
  }, [data]);

  const { panoramaSpots, hasPanoramaSpots } = usePanoramaSpots(
    data,
    quizQuestions,
    data?.titleen,
  );
  const spotConfig = useMemo(
    () => resolveScrollSpotConfig(data),
  [data]
  );
  const usePanoramaStripSpots = hasPanoramaSpots;

  const resolvedStripBounds = useMemo(
    () => resolveStripBoundsForSlices(data?.emakis, slices, data?.readingDirection),
    [data?.emakis, slices, data?.readingDirection]
  );
  const mappedStripSpots = useMemo(
    () => mapPanoramaSpotsToStrip(panoramaSpots, data?.emakis, slices, data?.readingDirection),
    [panoramaSpots, data?.emakis, slices, data?.readingDirection]
  );

  useEffect(() => {
    if (!isZoomed) return;

    const prev = prevTransformRef.current;
    if (prev.scale === scale && prev.panX === panX && prev.panY === panY) return;

    const rafId = requestAnimationFrame(() => {
      const stripEl = stripRef.current;
      const stageEl = stageRef?.current;
      const pinLayerEl = stripEl?.querySelector?.("[data-spotpins-layer]");
      const firstSliceEl = stripEl?.querySelector?.("[data-scene-index]");
      const appliedScale =
        Number.isFinite(scale) && scale > 0 ? scale : 1;
      const appliedPanX = Number.isFinite(panX) ? panX : 0;
      const appliedPanY = Number.isFinite(panY) ? panY : 0;
      logJumpVerify("QUIZ_JUMP_VERIFY", {
        phase: "zoomLayerDomApply",
        cssTransform: {
          scale: appliedScale,
          panX: appliedPanX,
          panY: appliedPanY,
          transform: stripEl?.style?.transform ?? null,
        },
        stripBoundingRect: stripEl?.getBoundingClientRect
          ? {
              x: stripEl.getBoundingClientRect().x,
              y: stripEl.getBoundingClientRect().y,
              width: stripEl.getBoundingClientRect().width,
              height: stripEl.getBoundingClientRect().height,
            }
          : null,
        stageBoundingRect: stageEl?.getBoundingClientRect
          ? {
              x: stageEl.getBoundingClientRect().x,
              y: stageEl.getBoundingClientRect().y,
              width: stageEl.getBoundingClientRect().width,
              height: stageEl.getBoundingClientRect().height,
            }
          : null,
      });
      logDebug("ZOOM:panSync", {
        scale,
        panX,
        panY,
        stripTransform: stripEl?.style?.transform,
        stripRect: stripEl?.getBoundingClientRect?.(),
        stripClientWidth: stripEl?.clientWidth,
        stripScrollWidth: stripEl?.scrollWidth,
        pinLayerRect: pinLayerEl?.getBoundingClientRect?.(),
        firstSliceRect: firstSliceEl?.getBoundingClientRect?.(),
        sampleSpot: mappedStripSpots?.[0]
          ? {
              id: mappedStripSpots[0].id,
              x: mappedStripSpots[0].x,
              y: mappedStripSpots[0].y,
            }
          : null,
      });
    });

    prevTransformRef.current = { scale, panX, panY };
    return () => cancelAnimationFrame(rafId);
  }, [isZoomed, scale, panX, panY, mappedStripSpots, stripRef, stageRef]);

  const panoramaLinkId = data?.linkId ?? slices[0]?.linkId;

  // [4] ビューポート・キャンバス描画 (View)
  // 非表示時はレンダリングを完全にスキップ
  if (!isZoomed) return null;
  const safeScale = Number.isFinite(scale) && scale > 0 ? scale : 1;
  const safePanX = Number.isFinite(panX) ? panX : 0;
  const safePanY = Number.isFinite(panY) ? panY : 0;

  // 画面最下部の極細プログレスバー: panX の可動域に対する現在位置（0〜1）
  // 絵巻様式（RTL）は右端で 0% → 左端で 100%（右から左へ進行）。
  // LTR のみ左端 0% → 右端 100% に反転する。
  const zoomProgress = (() => {
    const stageW = stageRef?.current?.clientWidth || 0;
    const contentW = stripRef?.current?.offsetWidth || 0;
    if (!stageW || !contentW) return null;
    const maxPan = Math.max(0, (contentW * safeScale - stageW) / 2);
    if (!maxPan) return 0;
    // 右端（panX = -maxPan）= 0 / 左端（panX = +maxPan）= 1
    const fromRight = Math.min(1, Math.max(0, (safePanX + maxPan) / (maxPan * 2)));
    return isLtr ? 1 - fromRight : fromRight;
  })();

  // 縦積みアクションバー（SNSショート風）は背景なしの白抜きアイコン＋極小ラベルで統一


  return (
    <div
      ref={zoomRef}
      data-zoom-layer="true"
      className="absolute inset-0 z-40 flex items-center justify-center overflow-hidden overscroll-contain bg-[#f5f0e6] cursor-grab select-none touch-none active:cursor-grabbing [animation:zoomLayerFadeIn_180ms_ease-out] motion-reduce:animate-none"
      role="dialog"
      aria-modal="true"
      aria-label={zoomMessages.dialogLabel || "Zoom view"}
      {...guardedHandlers}
    >
      {/* ビューポート測定用ステージ */}
      <div
        ref={stageRef}
        className="absolute inset-0 flex items-center justify-center overflow-hidden pointer-events-none"
      >
        {/*
          パノラマストリップコンテナ
          - data-zoom-strip="true": useEmakiZoomBridge の handleCaptureFromZoom が
            画面中央と交差するスライスを特定するためのサンプリングターゲット
        */}
        <div
          ref={stripRef}
          data-zoom-strip="true"
          className={stripClassName}
          style={{
            position: "relative",
            width: "max-content",
            minWidth: "100%",
            transform: `translate(${safePanX}px, ${safePanY}px) scale(${safeScale})`,
          }}
        >
          {slices.map((s) => {
            const aspectStyle =
              Number.isFinite(s.srcWidth) &&
              s.srcWidth > 0 &&
              Number.isFinite(s.srcHeight) &&
              s.srcHeight > 0
                ? { aspectRatio: `${s.srcWidth} / ${s.srcHeight}` }
                : undefined;

            return (
              <div
                key={s.key}
                data-scene-index={s.key}
                style={{
                  position: "relative",
                  display: "inline-block",
                  height: "100%",
                  pointerEvents: "auto",
                  ...aspectStyle,
                }}
                onPointerDown={stopIfSpotLikeControl}
                onPointerUp={stopIfSpotLikeControl}
                onTouchStart={stopIfSpotLikeControl}
                onTouchEnd={stopIfSpotLikeControl}
              >
                <img
                  data-scene-index={s.key}
                  className="block h-full w-auto max-w-none max-h-none object-contain flex-none pointer-events-none select-none [image-rendering:auto] [-webkit-user-drag:none]"
                  src={s.src}
                  alt=""
                  draggable={false}
                  loading={s.key === centerKey ? "eager" : "lazy"}
                  fetchpriority={s.key === centerKey ? "high" : "low"}
                  onError={() => {
                    if (process.env.NODE_ENV !== "production") {
                      console.warn("[ZoomLayer] ImageLoadError", { key: s.key, src: s.src });
                    }
                  }}
                  style={{
                    display: "block",
                    height: "100%",
                    width: "auto",
                    marginInlineEnd: "-1.5px",
                    transform: "scaleX(1.002)",
                    ...aspectStyle,
                  }}
                />
                {!usePanoramaStripSpots && s.spots?.length > 0 && !isEditSpotsMode && (
                  <SpotPins
                    spots={s.spots ?? []}
                    linkId={s.linkId}
                    zoomScale={safeScale}
                    data={data}
                    ebikiPickerEnabled={ebikiPickerEnabled}
                    onSelectSpot={onSelectSpot}
                    selectedSpotId={selectedSpotId}
                    getSpotKindClass={spotConfig.getSpotKindClass}
                  />
                )}
              </div>
            );
          })}
          {usePanoramaStripSpots && !isEditSpotsMode && (
            <SpotPins
              spots={mappedStripSpots}
              linkId={panoramaLinkId}
              zoomScale={safeScale}
              data={data}
              ebikiPickerEnabled={ebikiPickerEnabled}
              onSelectSpot={onSelectSpot}
              selectedSpotId={selectedSpotId}
              getSpotKindClass={spotConfig.getSpotKindClass}
            />
          )}
          {isEditSpotsMode && (
            <SpotEditLayer
              spots={mappedStripSpots.length ? mappedStripSpots : panoramaSpots}
              isPanorama
              layerSpace="strip"
              stripBounds={resolvedStripBounds}
              linkId={panoramaLinkId}
              zoomScale={safeScale}
              data={data}
              onSelectSpot={onSelectSpot}
              selectedSpotId={selectedSpotId}
              masterSpots={spotConfig.masterSpots}
              getSpotKindClass={spotConfig.getSpotKindClass}
            />
          )}
        </div>
      </div>

      <ZoomPlayerControls
        t={t}
        zoomMessages={zoomMessages}
        isShortUI={isShortUI}
        isPortrait={isPortrait}
        isCleanMode={isCleanMode}
        setIsCleanMode={setIsCleanMode}
        isZoomPlaying={isZoomPlaying}
        onToggleZoomPlay={onToggleZoomPlay}
        resetZoom={resetZoom}
        zoomIn={zoomIn}
        zoomOut={zoomOut}
        showHint={showHint}
        safeScale={safeScale}
        onCapture={onCapture}
        stripRef={stripRef}
        data={data}
        trackShortAction={trackShortAction}
        shortState={shortState}
        shortProgress={shortProgress}
        shortSavedHintVisible={shortSavedHintVisible}
        shortShareUnsupported={shortShareUnsupported}
        canShareShortFile={canShareShortFile}
        handleShareShortVideo={handleShareShortVideo}
        handleSaveShortVideo={handleSaveShortVideo}
        handleDismissShortVideo={handleDismissShortVideo}
        handleGenerateShortVideo={handleGenerateShortVideo}
        sceneLikeIndex={sceneLikeIndex}
        sceneLikeChapter={sceneLikeChapter}
        sceneShareUrl={sceneShareUrl}
        sceneShareTitle={sceneShareTitle}
        workTitle={workTitle}
        sceneHeading={sceneHeading}
        onOpenCommentary={onOpenCommentary}
        onOpenSectionIndexModal={onOpenSectionIndexModal}
        showSectionIndex={showSectionIndex}
        isCommentaryExpanded={isCommentaryExpanded}
        zoomProgress={zoomProgress}
        isLtr={isLtr}
        onAskAi={askAi}
        isAskingAi={isAskingAi}
        askAiToast={askAiToast}
        pendingAskAiPrompt={pendingAskAiPrompt}
        copyPendingPrompt={copyPendingPrompt}
      />
    </div>
  );
};

export default ZoomLayer;
